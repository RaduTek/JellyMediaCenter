import { useRef, useState } from 'react';
import { primaryImage } from '../../api/images';
import { facts } from '../../lib/format';
import { go } from '../../lib/router';
import { sound } from '../../lib/sound';
import { usePlayer } from '../../player/usePlayer';
import { menuFor } from '../context-menu/menuFor';
import { PlayState } from '../play-state/PlayState';
import { SelectionFrame } from '../selection-frame/SelectionFrame';
import { VideoHost } from '../video-host/VideoHost';

const open = () => go('playing');

/**
 * What is playing, in the corner of every page. Selecting it brings it forward with its name beside
 * it, while the page steps back. As with covers, the first tap selects it and the second opens it.
 */
export function Inset() {
    const s = usePlayer();
    const { item } = s;
    /** The press under way opens it, instead of only selecting it. */
    const opens = useRef(true);
    const [focused, setFocused] = useState(false);

    if (!item) {
        return null;
    }

    const audio = item.MediaType === 'Audio';
    const art = audio ? primaryImage(item, 300) : undefined;
    const [about] = facts(item);

    const onPointerDown = (e: React.PointerEvent) => {
        opens.current = e.pointerType !== 'touch' || e.currentTarget === document.activeElement;
    };

    const onClick = (e: React.MouseEvent<HTMLElement>) => {
        // Keys press it without a pointer.
        if (opens.current || e.detail === 0) {
            open();

            return;
        }

        e.preventDefault();
        void sound('move');
        // Not every browser does this by itself.
        e.currentTarget.focus({ preventScroll: true });
    };

    return (
        <button
            className={audio ? 'inset audio' : 'inset'}
            data-nav
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onPointerDown={onPointerDown}
            onClick={onClick}
            onContextMenu={menuFor(item, { open })}
            aria-label={`Now playing: ${item.Name}`}
        >
            <span className="inset-picture">
                <VideoHost />
                {audio && (art ? <img src={art} alt="" /> : <span className="disc" />)}
            </span>
            <SelectionFrame active={focused} />
            {/* Not in the picture, because its glow reaches over the edge. */}
            <PlayState />
            <span className="inset-text">
                <b>{item.Name}</b>
                {about && <span>{about}</span>}
                {s.error && <span>Cannot play</span>}
            </span>
        </button>
    );
}
