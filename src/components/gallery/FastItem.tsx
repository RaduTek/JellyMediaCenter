import { primaryImage } from '../../api/images';
import { Item } from '../../api/types';
import { withoutArticle } from '../../input/useTyping';
import { Shape } from './shapes';

/** What the list is sorted by begins with these. */
const letters = (name: string) => [...withoutArticle(name).trim()].slice(0, 2).join('');

/**
 * One item of a fast run: its picture above the line, or its name where the wall has only names,
 * and below the line the first two letters of its name, or a whole year.
 */
export function FastItem(p: { item: Item; shape: Shape; leaving: boolean }) {
    const { item, shape } = p;
    const image = primaryImage(item);

    const above = () => {
        if (shape === 'year') {
            return null;
        }

        if (shape === 'text') {
            return <span>{item.Name}</span>;
        }

        return (
            <div className="art">
                {image ? <img src={image} alt="" draggable={false} /> : <em>{item.Name}</em>}
            </div>
        );
    };

    return (
        <div className={p.leaving ? 'fast-item leaving' : 'fast-item'}>
            {above()}
            <b>{shape === 'year' ? item.Name : letters(item.Name)}</b>
        </div>
    );
}
