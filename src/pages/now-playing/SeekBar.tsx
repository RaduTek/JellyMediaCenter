import { useRef, useState } from 'react';
import { SeekPause, SeekPlay } from '../../icons';
import { clamp } from '../../lib/math';
import { clock } from '../../lib/format';
import { tick } from '../../lib/haptics';
import { unit } from '../../lib/unit';
import { player } from '../../player/Player';
import { usePlayer } from '../../player/usePlayer';
import { useGlide } from './useGlide';
import { useSeekScroll } from './useSeekScroll';

/** A press this close to the thumb takes hold of it, in pixels of the original. */
const REACH = 24;

/**
 * Where the film or song is. A press on the bar goes there; the thumb and the time above it can be
 * dragged, or moved with two fingers on a touchpad. Playback only follows once it is let go,
 * because every jump may have to be converted first.
 */
export function SeekBar({
    onHold,
    showBuffer,
}: {
    onHold?: (held: boolean) => void;
    showBuffer?: boolean;
}) {
    const s = usePlayer();
    const bar = useRef<HTMLDivElement>(null);
    /** Where it is being dragged to, from 0 to 1. */
    const [aim, setAim] = useState<number | null>(null);
    /** How far beside the middle of the thumb it was taken hold of. */
    const grip = useRef(0);
    /** It is moved by a press, not by a touchpad. */
    const pressed = useRef(false);

    const now = s.duration ? clamp(s.time / s.duration, 0, 1) : 0;
    const buffered = s.duration ? clamp(s.buffered / s.duration, 0, 1) : 0;
    const scrubbed = s.scrub !== null && s.duration ? s.scrub / s.duration : null;
    const target = aim ?? scrubbed;
    const at = target ?? now;
    const place = `calc(${at * 100}% + var(--behind) * 100%)`;
    const stopGlide = useGlide(bar, now);
    const time = target === null ? s.time : target * s.duration;

    const aimAt = (x: number) => {
        const { left, width } = bar.current!.getBoundingClientRect();

        return clamp((x - left) / width, 0, 1);
    };

    const hold = (to: number) => {
        stopGlide();
        setAim(to);
        onHold?.(true);
    };

    const letGo = () => {
        pressed.current = false;
        setAim(null);
        onHold?.(false);
    };

    /** Taking hold of the thumb without moving it changes nothing. */
    const seek = () => {
        if (aim !== null && aim !== now) {
            player.seek(aim * s.duration);
            tick();
        }

        letGo();
    };

    const stopScroll = useSeekScroll(bar, {
        onBegin: () => {
            if (pressed.current || !s.duration) {
                return false;
            }

            hold(now);

            return true;
        },
        onMove: (by) => {
            const { width } = bar.current!.getBoundingClientRect();
            setAim((from) => clamp((from ?? now) + by / width, 0, 1));
        },
        onEnd: seek,
    });

    const onPointerDown = (e: React.PointerEvent) => {
        if (e.button !== 0 || !e.isPrimary || !s.duration) {
            return;
        }

        const { left, width } = bar.current!.getBoundingClientRect();
        const beside = e.clientX - (left + now * width);
        const onBubble = !!(e.target as Element).closest('.bubble');
        const holds = onBubble || Math.abs(beside) < REACH * unit();

        stopScroll();
        pressed.current = true;
        grip.current = holds ? beside : 0;
        bar.current!.setPointerCapture(e.pointerId);
        hold(aimAt(e.clientX - grip.current));
        tick();
    };

    const onPointerMove = (e: React.PointerEvent) => {
        if (pressed.current) {
            setAim(aimAt(e.clientX - grip.current));
        }
    };

    const onPointerUp = () => {
        if (pressed.current) {
            seek();
        }
    };

    const onPointerCancel = () => {
        if (pressed.current) {
            letGo();
        }
    };

    // A finger that rests on the thumb is not asking for the details.
    const onContextMenu = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
    };

    return (
        <div
            className="seek"
            ref={bar}
            role="slider"
            aria-label="Position"
            aria-valuemin={0}
            aria-valuenow={Math.round(time)}
            aria-valuemax={Math.round(s.duration)}
            aria-valuetext={clock(time)}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerCancel}
            onContextMenu={onContextMenu}
        >
            <span className="seek-glow" />
            {showBuffer && buffered > 0 && (
                <span className="seek-buffer" style={{ width: `${buffered * 100}%` }} />
            )}
            <i style={{ width: place }} />
            <span className="bubble" style={{ left: place }}>
                {clock(time)}
                {s.paused ? <SeekPause /> : <SeekPlay />}
            </span>
            <span className="total">{clock(s.duration)}</span>
        </div>
    );
}
