import { setPlayed } from '../../api/library';
import { Item } from '../../api/types';
import { Line } from './Lines';

export const watched = (item: Item, refresh: () => void): Line => ({
    id: 'played',
    text: item.UserData?.Played ? 'mark as unwatched' : 'mark as watched',
    run: () => void setPlayed(item.Id, !item.UserData?.Played).then(refresh),
});
