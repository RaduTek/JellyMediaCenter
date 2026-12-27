import { Item } from '../../api/types';

/** A small picture between the number, if there is one, and the name. */
export function NamedPicture(p: {
    item: Item;
    image?: string;
    /** Watched, and how far. They belong on the picture. */
    marks: React.ReactNode;
}) {
    const { IndexNumber: number, Name: name } = p.item;

    // Three digits and more only fit when they are smaller.
    const long = number != null && number > 99;

    return (
        <>
            <span className={long ? 'cover-number long' : 'cover-number'}>{number}</span>
            <span className="cover-thumb">
                {p.image && <img src={p.image} alt="" loading="lazy" draggable={false} />}
                {p.marks}
            </span>
            <span className="cover-name">
                <span>{name}</span>
            </span>
        </>
    );
}
