import { useEffect, useState, useSyncExternalStore } from 'react';
import { getEpisodes, getItems, getSession, Item, onSession, TICKS } from './api';
import { go } from './nav';
import { player } from './player';

export const useSession = () => useSyncExternalStore(onSession, getSession);
export const usePlayer = () => useSyncExternalStore(player.subscribe, player.snapshot);

const cache = new Map<string, unknown>();
onSession(() => cache.clear());

/** Fetch with a stale-while-revalidate cache, so going back is instant but never outdated. */
export function useData<T>(key: string, fetcher: () => Promise<T>) {
  const version = useSyncExternalStore(player.subscribe, () => player.state.dataVersion);
  const [refreshes, setRefreshes] = useState(0);
  const [result, setResult] = useState<{ key: string; data?: T; error?: string }>({ key });
  useEffect(() => {
    let live = true;
    fetcher().then(
      (data) => {
        cache.set(key, data);
        if (live) setResult({ key, data });
      },
      (e: Error) => live && setResult({ key, error: e.message, data: cache.get(key) as T | undefined }),
    );
    return () => {
      live = false;
    };
    // fetcher is identified by key
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, version, refreshes]);
  const current = result.key === key ? result : undefined;
  return {
    data: current?.data ?? (cache.get(key) as T | undefined),
    error: current?.error,
    refresh: () => setRefreshes((n) => n + 1),
  };
}

export function clock(seconds: number) {
  const s = Math.max(0, Math.floor(seconds || 0));
  const mm = Math.floor(s / 60) % 60;
  const ss = String(s % 60).padStart(2, '0');
  const h = Math.floor(s / 3600);
  return h ? `${h}:${String(mm).padStart(2, '0')}:${ss}` : `${mm}:${ss}`;
}

export const minutes = (i: Item) => (i.RunTimeTicks ? `${Math.max(1, Math.round(i.RunTimeTicks / TICKS / 60))} min` : '');

export const airDate = (i: Item) => (i.PremiereDate ? new Date(i.PremiereDate).toLocaleDateString(undefined, { dateStyle: 'medium' }) : '');

export const episodeCode = (i: Item) =>
  i.IndexNumber == null ? '' : `${i.ParentIndexNumber != null ? `S${i.ParentIndexNumber} ` : ''}E${i.IndexNumber}`;

/** Second line under a title: whatever identifies this kind of item best. */
export function subtitle(i: Item): string {
  switch (i.Type) {
    case 'Episode':
      return [i.SeriesName, episodeCode(i), airDate(i)].filter(Boolean).join('  |  ');
    case 'MusicAlbum':
    case 'Audio':
      return [i.AlbumArtist, i.ProductionYear].filter(Boolean).join('  |  ');
    case 'Series':
      return [i.ProductionYear, i.OfficialRating, i.UserData?.UnplayedItemCount ? `${i.UserData.UnplayedItemCount} unwatched` : '']
        .filter(Boolean)
        .join('  |  ');
    default:
      return [i.ProductionYear, i.OfficialRating, minutes(i)].filter(Boolean).join('  |  ');
  }
}

/** The two lines under a title in a gallery. */
export function facts(i: Item): [string, string] {
  const join = (...parts: (string | number | undefined | false)[]) => parts.filter(Boolean).join('   ');
  switch (i.Type) {
    case 'MusicAlbum':
      return [
        i.AlbumArtist ?? '',
        join(
          i.ChildCount && `${i.ChildCount} ${i.ChildCount === 1 ? 'track' : 'tracks'}`,
          i.RunTimeTicks && clock(i.RunTimeTicks / TICKS),
          i.ProductionYear,
        ),
      ];
    case 'Audio':
      return [i.AlbumArtist ?? '', join(i.Album, i.RunTimeTicks && clock(i.RunTimeTicks / TICKS), i.ProductionYear)];
    case 'Episode':
      return [i.SeriesName ?? '', join(episodeCode(i), airDate(i), minutes(i))];
    case 'Series':
      return [join(i.ProductionYear, i.OfficialRating), i.UserData?.UnplayedItemCount ? `${i.UserData.UnplayedItemCount} unwatched` : ''];
    default:
      return [join(i.ProductionYear, i.OfficialRating), minutes(i)];
  }
}

export const resumeSeconds = (i: Item) => (i.UserData?.PlaybackPositionTicks ?? 0) / TICKS;

export async function playVideo(item: Item, fromStart = false) {
  go('playing');
  let queue = [item];
  if (item.Type === 'Episode' && item.SeriesId) {
    // Queue the rest of the series so the next episode follows on.
    const rest = await getEpisodes(item.SeriesId, { startItemId: item.Id, limit: 50 }).catch(() => null);
    if (rest?.Items[0]?.Id === item.Id) queue = rest.Items;
  }
  await player.play(queue, 0, fromStart ? 0 : resumeSeconds(item));
}

export const albumTracks = (id: string) =>
  getItems({ parentId: id, recursive: true, includeItemTypes: 'Audio', sortBy: 'ParentIndexNumber,IndexNumber,SortName' });

/** Shuffles favourite songs, or the whole library when nothing is marked yet. */
export async function playFavorites(musicId: string) {
  const songs = (isFavorite?: boolean) =>
    getItems({ parentId: musicId, recursive: true, includeItemTypes: 'Audio', sortBy: 'Random', limit: 200, isFavorite });
  let list = await songs(true);
  if (!list.Items.length) list = await songs();
  if (list.Items.length) await player.play(list.Items);
}

/** Plays everything of one type in a library, or in a part of it such as a genre. */
export async function playAll(parentId: string | undefined, type: 'Audio' | 'Movie', query: Record<string, string | boolean | undefined> = {}) {
  const sortBy = type === 'Audio' ? 'Album,ParentIndexNumber,IndexNumber,SortName' : 'SortName';
  const list = await getItems({ parentId: parentId || undefined, recursive: true, includeItemTypes: type, sortBy, limit: 1000, ...query });
  if (!list.Items.length) return;
  if (type === 'Movie') go('playing');
  await player.play(list.Items);
}

/** What Enter does on an item, wherever it is shown. */
export function open(item: Item, viewId = '') {
  switch (item.Type) {
    case 'Series':
      return go('series', item.Id);
    case 'Season':
      return go('series', item.SeriesId!, item.Id);
    case 'MusicAlbum':
      return go('album', item.Id);
    case 'MusicArtist':
      return go('library', viewId, 'artists', item.Id);
    case 'MusicGenre':
    case 'Genre':
      return go('library', viewId, 'genres', item.Id);
    case 'Audio':
      return void player.play([item]);
    case 'Photo':
      return go('photo', item.Id);
    default:
      return item.IsFolder ? go('folder', item.Id) : go('item', item.Id);
  }
}
