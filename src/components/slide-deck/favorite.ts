import { setFavorite } from '../../api/library';
import { Item } from '../../api/types';
import { Line } from './Lines';

export const favorite = (item: Item, refresh: () => void): Line => ({
    id: 'favorite',
    text: item.UserData?.IsFavorite ? 'remove from favorites' : 'add to favorites',
    run: () => void setFavorite(item.Id, !item.UserData?.IsFavorite).then(refresh),
});
