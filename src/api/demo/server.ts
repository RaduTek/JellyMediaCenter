import { ApiError } from '../ApiError';
import { NOT_PLAYABLE } from './notPlayable';
import { MediaSource, MediaStream, Query } from '../types';
import { loadCatalogue } from './catalogue';
import { find, sorted } from './query';
import { DemoItem } from './types';
import { forgetUserData, keepPosition, markFavorite, markPlayed, userDataOf } from './userData';

/** Takes the place of a Jellyfin server in the demo, with the requests this app makes of one. */

interface Request {
    method?: string;
    query?: Query;
    body?: unknown;
}

let library: Promise<Map<string, DemoItem>> | null = null;
let playlistsMade = 0;

async function load() {
    const { items } = await loadCatalogue();

    return new Map(items.map((item) => [item.Id, item]));
}

function getLibrary() {
    // It is tried again if it could not be loaded.
    library ??= load().catch((e: unknown) => {
        library = null;

        throw e;
    });

    return library;
}

function forget() {
    library = null;
    forgetUserData();
}

function outline(item: DemoItem): DemoItem {
    return { ...item, UserData: userDataOf(item) };
}

function listOf(items: DemoItem[], limit?: Query[string]) {
    const shown = items.slice(0, limit === undefined ? undefined : Number(limit));

    return { Items: shown.map(outline), TotalRecordCount: items.length };
}

function get(byId: Map<string, DemoItem>, id: string) {
    const item = byId.get(id);

    if (!item) {
        throw new ApiError(404, 'This is not part of the demo.');
    }

    return item;
}

/** The genres or artists that have something in a library. */
function groupsIn(byId: Map<string, DemoItem>, query: Query, key: 'GenreIds' | 'ArtistIds') {
    const inside = find(byId, { parentId: query.parentId, recursive: true });
    const ids = new Set(inside.flatMap((item) => item[key] ?? []));
    const groups = [...ids].map((id) => get(byId, id));

    return listOf(sorted(groups, 'SortName'));
}

function halfWatched(byId: Map<string, DemoItem>) {
    return [...byId.values()].filter((item) => userDataOf(item).PlaybackPositionTicks > 0);
}

function playbackOf(item: DemoItem, body: { EnableDirectPlay?: boolean }) {
    // Asked again without it, because the file itself did not play. Nothing here can convert it.
    if (!item.Url || body.EnableDirectPlay === false) {
        throw new ApiError(415, NOT_PLAYABLE);
    }

    const subtitles = (item.Subtitles ?? []).map((subtitle, i): MediaStream => ({
        Index: i + 2,
        Type: 'Subtitle',
        DisplayTitle: subtitle.Label,
        Language: subtitle.Language,
        DeliveryMethod: 'External',
        DeliveryUrl: subtitle.Url,
    }));

    const inPieces = item.Url.endsWith('.m3u8');

    const source: MediaSource = {
        Id: item.Id,
        SupportsDirectPlay: !inPieces,
        DirectUrl: inPieces ? undefined : item.Url,
        TranscodingUrl: inPieces ? item.Url : undefined,
        MediaStreams: subtitles,
    };

    return { PlaySessionId: 'demo', MediaSources: [source] };
}

function addPlaylist(byId: Map<string, DemoItem>, body: { Name: string; Ids: string[] }) {
    const cover = byId.get(body.Ids[0])?.AlbumPrimaryImageTag;
    playlistsMade++;

    const playlist: DemoItem = {
        Id: `playlist-new-${playlistsMade}`,
        Name: body.Name,
        Type: 'Playlist',
        MediaType: 'Audio',
        IsFolder: true,
        ChildCount: body.Ids.length,
        Songs: body.Ids,
        ImageTags: cover ? { Primary: cover } : {},
    };

    byId.set(playlist.Id, playlist);

    return { Id: playlist.Id };
}

function keepReport(byId: Map<string, DemoItem>, body: { ItemId: string; PositionTicks: number }) {
    keepPosition(get(byId, body.ItemId), body.PositionTicks);
}

/** The requests that name an item in their path: "/Items/{id}", "/UserPlayedItems/{id}" ... */
function answerAbout(byId: Map<string, DemoItem>, path: string, { method, body }: Request) {
    const [, kind, id, part] = path.split('/');
    const on = method === 'POST';

    switch (kind) {
        case 'Items':
            if (part === 'PlaybackInfo') {
                return playbackOf(get(byId, id), body as { EnableDirectPlay?: boolean });
            }

            return outline(get(byId, id));
        case 'Playlists':
            return listOf((get(byId, id).Songs ?? []).map((song) => get(byId, song)));
        case 'UserPlayedItems':
            return markPlayed(get(byId, id), on);
        case 'UserFavoriteItems':
            return markFavorite(get(byId, id), on);
        case 'Shows':
            // There are none.
            return listOf([]);
        default:
            throw new ApiError(404, 'The demo has no answer to this.');
    }
}

export async function answer(path: string, request: Request = {}): Promise<unknown> {
    const byId = await getLibrary();
    const query = request.query ?? {};

    switch (path) {
        case '/UserViews':
            return listOf([...byId.values()].filter((item) => item.Type === 'CollectionFolder'));
        case '/Items':
            return listOf(find(byId, query), query.limit);
        case '/UserItems/Resume':
            return listOf(halfWatched(byId), query.limit);
        case '/Genres':
        case '/MusicGenres':
            return groupsIn(byId, query, 'GenreIds');
        case '/Artists/AlbumArtists':
            return groupsIn(byId, query, 'ArtistIds');
        case '/Playlists':
            return addPlaylist(byId, request.body as { Name: string; Ids: string[] });
        case '/Sessions/Playing':
            return undefined;
        case '/Sessions/Playing/Progress':
        case '/Sessions/Playing/Stopped':
            return keepReport(byId, request.body as { ItemId: string; PositionTicks: number });
        case '/Sessions/Logout':
            return forget();
        default:
            return answerAbout(byId, path, request);
    }
}
