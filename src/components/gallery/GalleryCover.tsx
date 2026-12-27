import { primaryImage } from '../../api/images';
import { Item } from '../../api/types';

/** One cover on the wall. Where it stands and what it does is up to the gallery. */
export function GalleryCover(p: {
    item: Item;
    /** Shows the name only, without a picture. */
    text: boolean;
    selected: boolean;
    style: React.CSSProperties;
    onFocus: () => void;
    onClick: (e: React.MouseEvent<HTMLElement>) => void;
    onContextMenu: (e: React.MouseEvent<HTMLElement>) => void;
}) {
    const { item, selected } = p;
    const image = p.text ? undefined : primaryImage(item);
    const watched = item.UserData?.Played;
    const progress = item.UserData?.PlayedPercentage;

    const classes = ['cover', p.text && 'text', selected && 'selected'];

    return (
        <button
            className={classes.filter(Boolean).join(' ')}
            data-nav
            data-current={selected || undefined}
            tabIndex={selected ? 0 : -1}
            aria-label={item.Name}
            style={p.style}
            onFocus={p.onFocus}
            onClick={p.onClick}
            onContextMenu={p.onContextMenu}
        >
            {image ? (
                <img src={image} alt="" loading="lazy" draggable={false} />
            ) : (
                <em>{item.Name}</em>
            )}
            {watched && <i className="watched" aria-label="Watched" />}
            {!!progress && <i className="progress" style={{ width: `${progress}%` }} />}
        </button>
    );
}
