import { TICKS } from '../api/constants';
import { getEpisodes, getItems } from '../api/library';
import { Item } from '../api/types';
import { go } from '../lib/router';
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
