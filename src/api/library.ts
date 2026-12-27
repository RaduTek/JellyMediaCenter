import { api } from './client';
import { getSession } from './session';
import { Item, ItemList, Query } from './types';

const user = () => getSession()!.userId;

export const getViews = () => api<ItemList>('/UserViews', { query: { userId: user() } });

export const getItem = (id: string) => api<Item>(`/Items/${id}`, { query: { userId: user() } });

export const getItems = (query: Query) =>
    api<ItemList>('/Items', {
        query: { userId: user(), enableTotalRecordCount: false, imageTypeLimit: 1, ...query },
    });

export const getLatest = (parentId: string) =>
    api<Item[]>('/Items/Latest', {
        query: { userId: user(), parentId, limit: 12, imageTypeLimit: 1 },
    });

export const getResume = () =>
    api<ItemList>('/UserItems/Resume', {
        query: { userId: user(), limit: 12, mediaTypes: 'Video' },
    });

export const getNextUp = (seriesId?: string) =>
    api<ItemList>('/Shows/NextUp', {
        query: { userId: user(), limit: 12, seriesId, enableResumable: false },
    });

export const getPlaylists = (query?: Query) =>
    getItems({
        recursive: true,
        includeItemTypes: 'Playlist',
        sortBy: 'SortName',
        fields: 'ChildCount',
        ...query,
    });

/** In the order of the playlist. */
export const getPlaylistItems = (id: string, limit?: number) =>
    api<ItemList>(`/Playlists/${id}/Items`, {
        query: { userId: user(), imageTypeLimit: 1, limit },
    });

export const getGenres = (parentId: string, music: boolean) =>
    api<ItemList>(music ? '/MusicGenres' : '/Genres', {
        query: { userId: user(), parentId, sortBy: 'SortName' },
    });

/** Years are no items of the server, so they go by their number. */
const yearItem = (year: string, music: boolean): Item => ({
    Id: year,
    Name: year,
    Type: music ? 'MusicYear' : 'Year',
    IsFolder: true,
});

/** The years in which something of a type came out, the latest first. */
export async function getYears(parentId: string, type: string): Promise<ItemList> {
    const { Items } = await getItems({
        parentId,
        recursive: true,
        includeItemTypes: type,
        enableImages: false,
        enableUserData: false,
    });

    const years = new Set<number>();

    for (const { ProductionYear } of Items) {
        if (ProductionYear) {
            years.add(ProductionYear);
        }
    }

    const latestFirst = [...years].sort((a, b) => b - a);
    const list = latestFirst.map((year) => yearItem(String(year), type === 'MusicAlbum'));

    return { Items: list, TotalRecordCount: list.length };
}

export const getAlbumArtists = (parentId: string) =>
    api<ItemList>('/Artists/AlbumArtists', {
        query: { userId: user(), parentId, sortBy: 'SortName' },
    });

export const getSeasons = (seriesId: string) =>
    api<ItemList>(`/Shows/${seriesId}/Seasons`, { query: { userId: user() } });

export const getEpisodes = (seriesId: string, query: Query) =>
    api<ItemList>(`/Shows/${seriesId}/Episodes`, {
        query: { userId: user(), fields: 'Overview', ...query },
    });

export const setPlayed = (id: string, on: boolean) =>
    api(`/UserPlayedItems/${id}`, { method: on ? 'POST' : 'DELETE', query: { userId: user() } });

/** Only for this user; it can be shared from the server's own pages. */
export const createPlaylist = (name: string, songs: Item[]) =>
    api('/Playlists', {
        method: 'POST',
        body: {
            Name: name,
            Ids: songs.map((s) => s.Id),
            UserId: user(),
            MediaType: 'Audio',
            IsPublic: false,
        },
    });

export const setFavorite = (id: string, on: boolean) =>
    api(`/UserFavoriteItems/${id}`, { method: on ? 'POST' : 'DELETE', query: { userId: user() } });
