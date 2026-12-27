import { getAlbumArtists, getGenres, getItems } from '../../api/library';
import { Item, Query } from '../../api/types';
import { Pivot } from './types';

const sorted = (types: string, query: Query) => (parentId: string) =>
    getItems({ parentId, recursive: true, includeItemTypes: types, ...query });

export function pivotsFor(view: Item): Pivot[] {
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

    switch (view.CollectionType) {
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
                    id: 'added',
                    label: 'date added',
                    load: sorted('MusicAlbum', { sortBy: 'DateCreated', sortOrder: 'Descending' }),
                },
            ];
        default:
            return [
                {
                    id: 'title',
                    label: 'title',
                    load: (parentId) => getItems({ parentId, sortBy: 'IsFolder,SortName' }),
                },
                {
                    id: 'added',
                    label: 'date added',
                    load: (parentId) =>
                        getItems({ parentId, sortBy: 'DateCreated', sortOrder: 'Descending' }),
                },
            ];
    }
}
