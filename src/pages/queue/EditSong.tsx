import { TICKS } from '../../api/constants';
import { Item } from '../../api/types';
import { LIST } from '../../icons';
import { clock } from '../../lib/format';

interface Props {
    song: Item;
    first: boolean;
    last: boolean;
    onMove: (by: 1 | -1) => void;
    onRemove: () => void;
}

export function EditSong({ song, first, last, onMove, onRemove }: Props) {
    // Not "disabled" at the ends, because that would take the focus away.
    const move = (by: 1 | -1, end: boolean) => {
        if (!end) {
            onMove(by);
        }
    };

    return (
        <div className="song edit">
            <div className="song-name">
                <span>{song.Name}</span>
                <time>{clock((song.RunTimeTicks ?? 0) / TICKS)}</time>
            </div>
            <button
                className="glass-key"
                data-nav
                aria-label={`Move ${song.Name} up`}
                aria-disabled={first}
                onClick={() => move(-1, first)}
            >
                <LIST.up aria-hidden />
            </button>
            <button
                className="glass-key"
                data-nav
                aria-label={`Move ${song.Name} down`}
                aria-disabled={last}
                onClick={() => move(1, last)}
            >
                <LIST.down aria-hidden />
            </button>
            <button
                className="glass-key remove"
                data-nav
                aria-label={`Remove ${song.Name}`}
                onClick={onRemove}
            >
                <LIST.remove aria-hidden />
            </button>
        </div>
    );
}
