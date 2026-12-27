import { getAlbumArtists, getGenres, getItems } from '../../api/library';
import { ItemList, Query } from '../../api/types';
import { getPart, Part } from '../../lib/homeLibraries';
import { getMusicPlaylists, getPlaylistsBeside } from '../../lib/playlists';
import { Pivot } from './types';

const sorted = (types: string, query: Query) => (parentId: string) =>
    getItems({ parentId, recursive: true, includeItemTypes: types, ...query });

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
        {
            id: 'year',
            label: 'year',
            load: sorted(type, { sortBy: 'ProductionYear,SortName', sortOrder: 'Descending' }),
        },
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
