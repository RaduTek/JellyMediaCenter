import { TICKS } from '../api/constants';
import { getEpisodes, getItems } from '../api/library';
import { Item, ItemList, Query } from '../api/types';
import { go } from '../lib/router';
import { getSelection, Selection } from '../lib/selection';
import { player } from './Player';

export const resumeSeconds = (i: Item) => (i.UserData?.PlaybackPositionTicks ?? 0) / TICKS;

export async function playVideo(item: Item, fromStart = false) {
    go('playing');
    let queue = [item];

    if (item.Type === 'Episode' && item.SeriesId) {
        // Queue the rest of the series so the next episode follows on.
        const query = { startItemId: item.Id, limit: 50 };
        const rest = await getEpisodes(item.SeriesId, query).catch(() => null);

        if (rest?.Items[0]?.Id === item.Id) {
            queue = rest.Items;
        }
    }

    await player.play(queue, 0, fromStart ? 0 : resumeSeconds(item));
}

export const albumTracks = (id: string) =>
    getItems({
        parentId: id,
        recursive: true,
        includeItemTypes: 'Audio',
        sortBy: 'ParentIndexNumber,IndexNumber,SortName',
    });

/** Opens the player with these songs. */
export function playMusic(songs: Item[], index = 0) {
    if (songs[index]) {
        go('playing');
        void player.play(songs, index);
    }
}

const allSongs = (parentId: string | undefined, query: Query = {}) =>
    getItems({
        parentId: parentId || undefined,
        recursive: true,
        includeItemTypes: 'Audio',
        sortBy: 'Album,ParentIndexNumber,IndexNumber,SortName',
        limit: 1000,
        ...query,
    });

/** The songs an item of a music library stands for, or null if it is something else. */
function songsOf({ item, viewId }: Selection): Promise<ItemList> | null {
    switch (item.Type) {
        case 'Audio':
            return Promise.resolve({ Items: [item], TotalRecordCount: 1 });
        case 'MusicAlbum':
            return albumTracks(item.Id);
        case 'MusicArtist':
            return allSongs(viewId, { albumArtistIds: item.Id });
        case 'MusicGenre':
            return allSongs(viewId, { genreIds: item.Id });
        default:
            return null;
    }
}

export const isPlayable = (selection: Selection | null) =>
    !!selection && /^(Audio|MusicAlbum|MusicArtist|MusicGenre)$/.test(selection.item.Type);

/** The play button: with nothing to pause or resume, it plays the selected music. */
export async function playOrPause() {
    if (player.state.item) {
        player.toggle();

        return;
    }

    const selection = getSelection();
    const songs = selection && (await songsOf(selection));

    if (songs?.Items.length) {
        await player.play(songs.Items);
    }
}

/** Plays all songs of a library or a part of it, beginning with what is selected there. */
export async function playAllSongs(parentId: string, query: Query = {}) {
    const selection = getSelection();
    const selected = selection && songsOf(selection);
    const [first, all] = await Promise.all([selected, allSongs(parentId, query)]);
    const start = first?.Items ?? [];
    const taken = new Set(start.map((s) => s.Id));
    const rest = all.Items.filter((s) => !taken.has(s.Id));

    await player.play([...start, ...rest]);
}

/** Shuffles favourite songs, or the whole library when nothing is marked yet. */
export async function playFavorites(musicId: string) {
    const songs = (isFavorite?: boolean) =>
        getItems({
            parentId: musicId,
            recursive: true,
            includeItemTypes: 'Audio',
            sortBy: 'Random',
            limit: 200,
            isFavorite,
        });

    let list = await songs(true);

    if (!list.Items.length) {
        list = await songs();
    }

    if (list.Items.length) {
        await player.play(list.Items);
    }
}

/** Plays everything of one type in a library, or in a part of it such as a genre. */
export async function playAll(
    parentId: string | undefined,
    type: 'Audio' | 'Movie',
    query: Record<string, string | boolean | undefined> = {},
) {
    const sortBy = type === 'Audio' ? 'Album,ParentIndexNumber,IndexNumber,SortName' : 'SortName';

    const list = await getItems({
        parentId: parentId || undefined,
        recursive: true,
        includeItemTypes: type,
        sortBy,
        limit: 1000,
        ...query,
    });

    if (!list.Items.length) {
        return;
    }

    if (type === 'Movie') {
        go('playing');
    }

    await player.play(list.Items);
}
