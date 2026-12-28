import { primaryImage } from '../../api/images';
import { Item } from '../../api/types';
import { WatchedBall } from '../../icons';
import { Part } from '../../lib/homeLibraries';
import { SelectionFrame } from '../selection-frame/SelectionFrame';
import { NamedPicture } from './NamedPicture';
import { VideoFolder } from './VideoFolder';
import { Shape } from './shapes';

/**
 * One cover on the wall. Where it stands and what it does is up to the gallery, which also has the
 * selection frame, except for the one round a picture with a name.
 */
export function GalleryCover(p: {
    item: Item;
    /** As "text" or "year" it shows only the name, as "named" or "episode" a picture too. */
    shape: Shape;
    /** Which part of a home library is shown. */
    part?: Part;
    col: number;
    row: number;
    /** Has its picture loaded even while it is out of view. */
    eager: boolean;
    selected: boolean;
    style: React.CSSProperties;
    onFocus: () => void;
    onClick: (e: React.MouseEvent<HTMLElement>) => void;
    onContextMenu: (e: React.MouseEvent<HTMLElement>) => void;
}) {
    const { item, shape, part, selected } = p;
    const plain = shape === 'text' || shape === 'year';
    const loading = p.eager ? 'eager' : 'lazy';
    const image = plain ? undefined : primaryImage(item);
    const watched = item.UserData?.Played;
    const progress = item.UserData?.PlayedPercentage;

    const numbered = shape === 'episode';
    const named = shape === 'named' || numbered;
    const isFolder = item.Type === 'Folder' || item.Type === 'PhotoAlbum';
    const folder = (shape === 'video' || shape === 'square') && isFolder;
    const lettered = plain || named;

    const classes = [
        'cover',
        plain && 'text',
        shape === 'year' && 'year',
        named && 'named',
        numbered && 'numbered',
        folder && 'folder',
        selected && 'selected',
    ];

    const marks = (
        <>
            {watched && (
                <i className="watched" aria-label="Watched">
                    <WatchedBall />
                </i>
            )}
            {!!progress && <i className="progress" style={{ width: `${progress}%` }} />}
        </>
    );

    const picture = () => {
        if (named) {
            return (
                <NamedPicture
                    item={item}
                    numbered={numbered}
                    image={image}
                    loading={loading}
                    marks={marks}
                />
            );
        }

        if (folder) {
            return <VideoFolder folder={item} part={part} />;
        }

        if (image) {
            return <img src={image} alt="" loading={loading} draggable={false} />;
        }

        return <em>{item.Name}</em>;
    };

    return (
        <button
            className={classes.filter(Boolean).join(' ')}
            data-nav
            data-col={p.col}
            data-row={p.row}
            data-current={selected || undefined}
            data-loose={lettered || undefined}
            tabIndex={selected ? 0 : -1}
            aria-label={item.Name}
            style={p.style}
            onFocus={p.onFocus}
            onClick={p.onClick}
            onContextMenu={p.onContextMenu}
        >
            {picture()}
            {!named && marks}
            {selected && named && <SelectionFrame />}
        </button>
    );
}
