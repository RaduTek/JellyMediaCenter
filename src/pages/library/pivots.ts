import { getAlbumArtists, getGenres, getItems, getYears } from '../../api/library';
import { ItemList, Query } from '../../api/types';
import { getPart, Part } from '../../lib/homeLibraries';
import { getMusicPlaylists, getPlaylistsBeside } from '../../lib/playlists';
import { Pivot } from './types';

const sorted = (types: string, query: Query) => (parentId: string) =>
    getItems({ parentId, recursive: true, includeItemTypes: types, ...query });

/** What is listed of a "CollectionType" that has a tab with years. */
export function typeOf(contents?: string) {
    switch (contents) {
        case 'movies':
            return 'Movie';
        case 'tvshows':
            return 'Series';
        case 'music':
            return 'MusicAlbum';
        default:
            return undefined;
    }
}

/** Each of them opens on a page of its own, see YearScreen. */
const byYear = (type: string): Pivot => ({
    id: 'year',
    label: 'year',
    load: (parentId) => getYears(parentId, type),
});

/** By name and by date, for everything without tabs of its own. */
const plain = (load: (parentId: string, query: Query) => Promise<ItemList>): Pivot[] => [
    {
        id: 'title',
        label: 'title',
        load: (parentId) => load(parentId, { sortBy: 'IsFolder,SortName' }),
    },
    {
        id: 'added',
        label: 'date added',
        load: (parentId) => load(parentId, { sortBy: 'DateCreated', sortOrder: 'Descending' }),
    },
];

/** For a "CollectionType" of Jellyfin. With a part, only that part of a home library. */
export function pivotsFor(contents?: string, part?: Part): Pivot[] {
    const video = (type: string): Pivot[] => [
        { id: 'title', label: 'title', load: sorted(type, { sortBy: 'SortName' }) },
        {
            id: 'genres',
            label: 'genre',
            groupBy: 'genreIds',
            load: (v) => getGenres(v, false),
            loadGroup: (v, g) => sorted(type, { sortBy: 'SortName', genreIds: g })(v),
        },
        byYear(type),
        {
            id: 'added',
            label: 'date added',
            load: sorted(type, { sortBy: 'DateCreated', sortOrder: 'Descending' }),
        },
        {
            id: 'unwatched',
            label: 'unwatched',
            load: sorted(type, { sortBy: 'SortName', isPlayed: false }),
            only: { isPlayed: false },
        },
        {
            id: 'favorites',
            label: 'favorites',
            load: sorted(type, { sortBy: 'SortName', isFavorite: true }),
            only: { isFavorite: true },
        },
    ];

    switch (contents) {
        case 'movies':
            return video('Movie');
        case 'tvshows':
            return video('Series');
        case 'music':
            return [
                {
                    id: 'albums',
                    label: 'albums',
                    load: sorted('MusicAlbum', { sortBy: 'SortName' }),
                },
                {
                    id: 'artists',
                    label: 'artists',
                    groupBy: 'albumArtistIds',
                    load: getAlbumArtists,
                    loadGroup: (v, a) =>
                        sorted('MusicAlbum', {
                            sortBy: 'ProductionYear,SortName',
                            albumArtistIds: a,
                        })(v),
                },
                {
                    id: 'genres',
                    label: 'genres',
                    groupBy: 'genreIds',
                    load: (v) => getGenres(v, true),
                    loadGroup: (v, g) =>
                        sorted('MusicAlbum', { sortBy: 'SortName', genreIds: g })(v),
                },
                byYear('MusicAlbum'),
                {
                    id: 'playlists',
                    label: 'playlists',
                    load: () => getMusicPlaylists(),
                },
                {
                    id: 'added',
                    label: 'date added',
                    load: sorted('MusicAlbum', { sortBy: 'DateCreated', sortOrder: 'Descending' }),
                },
            ];
        case 'playlists':
            return plain((_parentId, query) => getPlaylistsBeside(query));
        default:
            if (part) {
                return plain((parentId, query) => getPart(parentId, part, query));
            }

            return plain((parentId, query) => getItems({ parentId, ...query }));
    }
}
