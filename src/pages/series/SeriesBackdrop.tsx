import { backdropImage } from '../../api/images';
import { Item } from '../../api/types';

export function SeriesBackdrop({ item }: { item: Item }) {
    const url = backdropImage(item);

    return url ? <div className="backdrop" style={{ backgroundImage: `url("${url}")` }} /> : null;
}
