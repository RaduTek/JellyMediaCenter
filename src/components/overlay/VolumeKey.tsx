import { useEffect, useRef } from 'react';
import { TRANSPORT } from '../../icons';
import { tick } from '../../lib/haptics';
import { player } from '../../player/Player';

/** Milliseconds until a held button starts to repeat, and between its steps. */
const WAIT = 400;
const PACE = 80;

/** A volume button of the transport controls. It repeats while it is held down. */
export function VolumeKey({ label, by }: { label: string; by: 1 | -1 }) {
    const Icon = by > 0 ? TRANSPORT.plus : TRANSPORT.minus;
    const timer = useRef(0);
    /** The press under way has repeated, so letting go is not another step. */
    const repeated = useRef(false);

    const stop = () => clearTimeout(timer.current);

    useEffect(() => stop, []);

    const repeat = () => {
        repeated.current = true;

        // Nothing more to do at either end.
        if (player.changeVolume(by)) {
            tick();
            timer.current = window.setTimeout(repeat, PACE);
        }
    };

    const onPointerDown = (e: React.PointerEvent) => {
        stop();
        repeated.current = false;

        if (e.button === 0) {
            timer.current = window.setTimeout(repeat, WAIT);
        }
    };

    const onClick = (e: React.MouseEvent) => {
        stop();

        if (repeated.current) {
            repeated.current = false;
            e.preventDefault();

            return;
        }

        player.changeVolume(by);
    };

    // A long press is not asking for a menu here.
    const onContextMenu = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
    };

    return (
        <button
            className="tkey held"
            aria-label={label}
            title={label}
            tabIndex={-1}
            onPointerDown={onPointerDown}
            onPointerUp={stop}
            onPointerLeave={stop}
            onPointerCancel={stop}
            onClick={onClick}
            onContextMenu={onContextMenu}
        >
            <Icon />
        </button>
    );
}
