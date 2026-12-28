import { Item } from '../../api/types';
import { FadingLines } from '../fading-lines/FadingLines';

/** A small picture with the name beside it. */
export function NamedPicture(p: {
    item: Item;
    /** Has the number in front of the picture. Without one its place stays empty. */
    numbered: boolean;
    image?: string;
    loading: 'eager' | 'lazy';
    /** Watched, and how far. They belong on the picture. */
    marks: React.ReactNode;
}) {
    const { IndexNumber: number, Name: name } = p.item;

    // Three digits and more only fit when they are smaller.
    const long = number != null && number > 99;

    return (
        <>
            {p.numbered && (
                <span className={long ? 'cover-number long' : 'cover-number'}>{number}</span>
            )}
            <span className="cover-thumb">
                {p.image && <img src={p.image} alt="" loading={p.loading} draggable={false} />}
                {p.marks}
            </span>
            <span className="cover-name">
                <FadingLines lines={2}>{name}</FadingLines>
            </span>
        </>
    );
}
