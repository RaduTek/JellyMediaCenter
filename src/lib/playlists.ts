import { getPlaylistItems, getPlaylists, getViews } from '../api/library';
import { Item, ItemList, Query } from '../api/types';

/**
 * Lists of TV channels can pass for music as well. None of their entries are in the library, so
 * they turn out empty.
 */
export const isMusicPlaylist = (item: Item) =>
    item.Type === 'Playlist' && item.MediaType === 'Audio' && item.ChildCount !== 0;

/** Jellyfin calls what is in the list files it finds "Unknown", so their first entry tells. */
async function identify(playlist: Item): Promise<Item> {
    const known = playlist.MediaType && playlist.MediaType !== 'Unknown';

    if (known || playlist.ChildCount === 0) {
        return playlist;
    }

    const list = await getPlaylistItems(playlist.Id, 1).catch(() => null);

    return { ...playlist, MediaType: list?.Items[0]?.MediaType };
}

async function getIdentified(query?: Query) {
    const { Items } = await getPlaylists(query);

    // The server's length of a playlist is far off, so better none.
    const playlists = Items.map((item) => ({ ...item, RunTimeTicks: undefined }));

    return Promise.all(playlists.map(identify));
}

function listOf(Items: Item[]): ItemList {
    return { Items, TotalRecordCount: Items.length };
}

export async function getMusicPlaylists(query?: Query) {
    const playlists = await getIdentified(query);

    return listOf(playlists.filter(isMusicPlaylist));
}

/** The playlists that the music library does not show; all of them if there is none. */
export async function getPlaylistsBeside(query?: Query) {
    const [views, playlists] = await Promise.all([getViews(), getIdentified(query)]);

    if (!views.Items.some((view) => view.CollectionType === 'music')) {
        return listOf(playlists);
    }

    return listOf(playlists.filter((item) => !isMusicPlaylist(item)));
}
