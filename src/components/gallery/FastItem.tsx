import { primaryImage } from '../../api/images';
import { Item } from '../../api/types';
import { withoutArticle } from '../../input/useTyping';

/** What the list is sorted by begins with these. */
const letters = (name: string) => [...withoutArticle(name).trim()].slice(0, 2).join('');

/** One item of a fast run: its picture and the first two letters of its name, or a whole year. */
export function FastItem({ item, leaving }: { item: Item; leaving: boolean }) {
    const image = primaryImage(item);
    const year = item.Type === 'Year' || item.Type === 'MusicYear';

    return (
        <div className={leaving ? 'fast-item leaving' : 'fast-item'}>
            <div className="art">
                {image ? <img src={image} alt="" draggable={false} /> : <em>{item.Name}</em>}
            </div>
            <b>{year ? item.Name : letters(item.Name)}</b>
        </div>
    );
}
