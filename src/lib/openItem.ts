import { Item } from '../api/types';
import { Part } from './homeLibraries';
import { isMusicPlaylist } from './playlists';
import { go } from './router';
import { seedData } from './useData';

/**
 * What Enter does on an item, wherever it is shown. Folders go on showing only the part of a home
 * library they were found in.
 */
export function openItem(item: Item, viewId = '', part?: Part) {
    seedData(`item.${item.Id}`, item);

    if (isMusicPlaylist(item)) {
        return go('playlist', item.Id);
    }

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
        case 'MusicYear':
        case 'Year':
            return go('year', viewId, item.Id);
        case 'Audio':
            return go('song', item.Id);
        case 'Photo':
            return go('photo', item.Id);
        default:
            if (!item.IsFolder) {
                return go('item', item.Id);
            }

            return part ? go('folder', item.Id, part) : go('folder', item.Id);
    }
}
