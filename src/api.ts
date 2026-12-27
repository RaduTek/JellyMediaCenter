/** Minimal Jellyfin client: plain fetch, so everything goes through ordinary CORS requests. */

export const VERSION = '0.1.0';
export const TICKS = 10_000_000;

export interface Session {
  server: string;
  serverName: string;
  userId: string;
  userName: string;
  token: string;
}

export interface MediaStream {
  Index: number;
  Type: 'Video' | 'Audio' | 'Subtitle' | string;
  DisplayTitle?: string;
  Language?: string;
  DeliveryMethod?: string;
  DeliveryUrl?: string;
}

export interface MediaSource {
  Id: string;
  Container?: string;
  SupportsDirectPlay: boolean;
  TranscodingUrl?: string;
  MediaStreams?: MediaStream[];
  DefaultAudioStreamIndex?: number;
  DefaultSubtitleStreamIndex?: number;
}

export interface Item {
  Id: string;
  Name: string;
  Type: string;
  MediaType?: string;
  CollectionType?: string;
  IsFolder?: boolean;
  Overview?: string;
  ProductionYear?: number;
  PremiereDate?: string;
  OfficialRating?: string;
  CommunityRating?: number;
  RunTimeTicks?: number;
  IndexNumber?: number;
  ParentIndexNumber?: number;
  ChildCount?: number;
  Genres?: string[];
  People?: { Name: string; Type: string; Role?: string }[];
  SeriesId?: string;
  SeriesName?: string;
  SeasonId?: string;
  AlbumId?: string;
  Album?: string;
  AlbumArtist?: string;
  AlbumPrimaryImageTag?: string;
  SeriesPrimaryImageTag?: string;
  ImageTags?: Record<string, string>;
  BackdropImageTags?: string[];
  ParentBackdropItemId?: string;
  ParentBackdropImageTags?: string[];
  UserData?: {
    PlaybackPositionTicks: number;
    PlayedPercentage?: number;
    UnplayedItemCount?: number;
    Played: boolean;
    IsFavorite: boolean;
  };
}

export interface ItemList {
  Items: Item[];
  TotalRecordCount: number;
}

interface AuthResult {
  AccessToken: string;
  User: { Id: string; Name: string };
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

// ---- session -------------------------------------------------------------

const SESSION_KEY = 'jmc.session';
let session: Session | null = JSON.parse(localStorage.getItem(SESSION_KEY) ?? 'null');
const sessionListeners = new Set<() => void>();

export const getSession = () => session;
export function setSession(next: Session | null) {
  session = next;
  if (next) localStorage.setItem(SESSION_KEY, JSON.stringify(next));
  else localStorage.removeItem(SESSION_KEY);
  sessionListeners.forEach((l) => l());
}
export function onSession(l: () => void) {
  sessionListeners.add(l);
  return () => void sessionListeners.delete(l);
}

function deviceId() {
  let id = localStorage.getItem('jmc.device');
  if (!id) {
    // crypto.randomUUID only exists on https pages; this app is often served over plain http.
    id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
    localStorage.setItem('jmc.device', id);
  }
  return id;
}

function browserName() {
  const ua = navigator.userAgent;
  return ['Edg', 'Firefox', 'Chrome', 'Safari'].find((n) => ua.includes(n))?.replace('Edg', 'Edge') ?? 'Browser';
}

function authHeader(token?: string) {
  const parts = [
    `Client="Jelly Media Center"`,
    `Device="${browserName()}"`,
    `DeviceId="${deviceId()}"`,
    `Version="${VERSION}"`,
  ];
  if (token) parts.push(`Token="${token}"`);
  return `MediaBrowser ${parts.join(', ')}`;
}

// ---- transport -----------------------------------------------------------

type Query = Record<string, string | number | boolean | undefined>;
interface Options {
  method?: string;
  query?: Query;
  body?: unknown;
  keepalive?: boolean;
  signal?: AbortSignal;
}

async function request<T>(server: string, token: string | undefined, path: string, o: Options = {}): Promise<T> {
  const url = new URL(server + path);
  for (const [k, v] of Object.entries(o.query ?? {})) if (v !== undefined) url.searchParams.set(k, String(v));
  const headers: Record<string, string> = { Authorization: authHeader(token) };
  if (o.body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(url, {
    method: o.method ?? 'GET',
    headers,
    body: o.body === undefined ? undefined : JSON.stringify(o.body),
    keepalive: o.keepalive,
    signal: o.signal,
  });
  if (!res.ok) throw new ApiError(res.status, `The server answered ${res.status} for ${path}`);
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export async function api<T>(path: string, o?: Options): Promise<T> {
  const s = session;
  if (!s) throw new ApiError(401, 'Not signed in');
  try {
    return await request<T>(s.server, s.token, path, o);
  } catch (e) {
    if (e instanceof ApiError && e.status === 401 && session === s) setSession(null);
    throw e;
  }
}

// ---- connecting ----------------------------------------------------------

/** Resolve what the user typed to a reachable server base URL. */
export async function findServer(input: string): Promise<{ server: string; name: string }> {
  const raw = input.trim().replace(/\/+$/, '').replace(/\/web(\/index\.html)?$/, '');
  if (!raw) throw new Error('Enter the address of your Jellyfin server.');
  const candidates = /^https?:\/\//i.test(raw)
    ? [raw]
    : [`https://${raw}`, `http://${raw}`, ...(/:\d+/.test(raw) ? [] : [`http://${raw}:8096`])];
  for (const server of candidates) {
    try {
      const info = await request<{ ServerName?: string; Id?: string }>(server, undefined, '/System/Info/Public', {
        signal: AbortSignal.timeout(6000),
      });
      if (info?.Id) return { server, name: info.ServerName ?? server };
    } catch {
      // try the next candidate
    }
  }
  const mixed = location.protocol === 'https:' && !raw.startsWith('https://');
  throw new Error(
    mixed
      ? 'Could not reach that server over https. This page is served over https, so the browser blocks plain http servers.'
      : 'Could not reach that server. Check the address, and that Jellyfin allows this site under Networking > CORS hosts.',
  );
}

const finish = (server: string, serverName: string, r: AuthResult) =>
  setSession({ server, serverName, userId: r.User.Id, userName: r.User.Name, token: r.AccessToken });

export async function signIn(server: string, name: string, Username: string, Pw: string) {
  try {
    finish(server, name, await request<AuthResult>(server, undefined, '/Users/AuthenticateByName', { method: 'POST', body: { Username, Pw } }));
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) throw new Error('That user name or password is not right.');
    throw e;
  }
}

/** Quick Connect: shows a code, resolves once it was approved on another device. */
export async function quickConnect(server: string, name: string, onCode: (c: string) => void, signal: AbortSignal) {
  let start: { Secret: string; Code: string };
  try {
    start = await request(server, undefined, '/QuickConnect/Initiate', { method: 'POST', signal });
  } catch (e) {
    if (e instanceof ApiError) throw new Error('Quick Connect is turned off on this server.');
    throw e;
  }
  onCode(start.Code);
  while (!signal.aborted) {
    await new Promise((r) => setTimeout(r, 3000));
    if (signal.aborted) return;
    const state = await request<{ Authenticated: boolean }>(server, undefined, '/QuickConnect/Connect', {
      query: { secret: start.Secret },
      signal,
    });
    if (state.Authenticated) {
      finish(server, name, await request<AuthResult>(server, undefined, '/Users/AuthenticateWithQuickConnect', { method: 'POST', body: { Secret: start.Secret } }));
      return;
    }
  }
}

export async function signOut() {
  await api('/Sessions/Logout', { method: 'POST' }).catch(() => {});
  setSession(null);
}

// ---- library -------------------------------------------------------------

const user = () => session!.userId;

export const getViews = () => api<ItemList>('/UserViews', { query: { userId: user() } });
export const getItem = (id: string) => api<Item>(`/Items/${id}`, { query: { userId: user() } });
export const getItems = (query: Query) =>
  api<ItemList>('/Items', { query: { userId: user(), enableTotalRecordCount: false, imageTypeLimit: 1, ...query } });
export const getLatest = (parentId: string) =>
  api<Item[]>('/Items/Latest', { query: { userId: user(), parentId, limit: 12, imageTypeLimit: 1 } });
export const getResume = () =>
  api<ItemList>('/UserItems/Resume', { query: { userId: user(), limit: 12, mediaTypes: 'Video' } });
export const getNextUp = (seriesId?: string) =>
  api<ItemList>('/Shows/NextUp', { query: { userId: user(), limit: 12, seriesId, enableResumable: false } });
export const getGenres = (parentId: string, music: boolean) =>
  api<ItemList>(music ? '/MusicGenres' : '/Genres', { query: { userId: user(), parentId, sortBy: 'SortName' } });
export const getAlbumArtists = (parentId: string) =>
  api<ItemList>('/Artists/AlbumArtists', { query: { userId: user(), parentId, sortBy: 'SortName' } });
export const getSeasons = (seriesId: string) =>
  api<ItemList>(`/Shows/${seriesId}/Seasons`, { query: { userId: user() } });
export const getEpisodes = (seriesId: string, query: Query) =>
  api<ItemList>(`/Shows/${seriesId}/Episodes`, { query: { userId: user(), fields: 'Overview', ...query } });

export const setPlayed = (id: string, on: boolean) =>
  api(`/UserPlayedItems/${id}`, { method: on ? 'POST' : 'DELETE', query: { userId: user() } });
export const setFavorite = (id: string, on: boolean) =>
  api(`/UserFavoriteItems/${id}`, { method: on ? 'POST' : 'DELETE', query: { userId: user() } });

// ---- images --------------------------------------------------------------

const imageUrl = (id: string, type: string, tag: string, height: number) =>
  `${session!.server}/Items/${id}/Images/${type}?tag=${tag}&fillHeight=${height}&quality=90`;

export function primaryImage(i: Item, height = 480): string | undefined {
  if (i.ImageTags?.Primary) return imageUrl(i.Id, 'Primary', i.ImageTags.Primary, height);
  if (i.AlbumId && i.AlbumPrimaryImageTag) return imageUrl(i.AlbumId, 'Primary', i.AlbumPrimaryImageTag, height);
  if (i.SeriesId && i.SeriesPrimaryImageTag) return imageUrl(i.SeriesId, 'Primary', i.SeriesPrimaryImageTag, height);
}

export function backdropImage(i: Item, height = 1080): string | undefined {
  if (i.BackdropImageTags?.[0]) return imageUrl(i.Id, 'Backdrop', i.BackdropImageTags[0], height);
  if (i.ParentBackdropItemId && i.ParentBackdropImageTags?.[0])
    return imageUrl(i.ParentBackdropItemId, 'Backdrop', i.ParentBackdropImageTags[0], height);
}

/** Media elements cannot send headers, so the token travels in the query string. */
export function mediaUrl(path: string, query: Record<string, string> = {}) {
  const url = new URL(session!.server + path);
  for (const [k, v] of Object.entries(query)) url.searchParams.set(k, v);
  if (!/[?&]api_?key=/i.test(url.search)) url.searchParams.set('ApiKey', session!.token);
  return url.toString();
}
