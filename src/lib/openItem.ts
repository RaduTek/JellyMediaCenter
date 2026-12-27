import { Item } from '../api/types';
import { player } from '../player/Player';
import { go } from './router';

/** What Enter does on an item, wherever it is shown. */
export function openItem(item: Item, viewId = '') {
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
