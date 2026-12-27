import { RefObject, useEffect, useRef } from 'react';
import { isNotch } from '../../input/gestures';

interface SeekScroll {
    /** Tells whether the bar can be moved now. */
    onBegin: () => boolean;
    /** How far the fingers moved since the last time, in CSS pixels and to the right. */
    onMove: (by: number) => void;
    onEnd: () => void;
}

/** Without news for this many milliseconds the fingers are off the touchpad, or have stopped. */
const QUIET = 250;

/**
 * Two fingers that move sideways on a touchpad while the pointer is on the bar. The thumb goes the
 * way the fingers go, as content does with natural scrolling. Returns what breaks it off.
 */
export function useSeekScroll(bar: RefObject<HTMLElement | null>, handlers: SeekScroll) {
    const live = useRef(handlers);
    live.current = handlers;
    const scroll = useRef<{ follows: boolean; timer: number } | null>(null);

    const cancel = () => {
        clearTimeout(scroll.current?.timer);
        scroll.current = null;
    };

    useEffect(() => {
        const el = bar.current!;

        const end = () => {
            const follows = scroll.current?.follows;
            scroll.current = null;

            if (follows) {
                live.current.onEnd();
            }
        };

        const onWheel = (e: WheelEvent) => {
            // Pinch zoom, and the wheel of a mouse.
            if (e.ctrlKey || e.shiftKey || isNotch(e)) {
                return;
            }

            // Browsers would go back a page.
            e.preventDefault();

            if (!scroll.current) {
                const sideways = Math.abs(e.deltaX) > Math.abs(e.deltaY);
                scroll.current = { follows: sideways && live.current.onBegin(), timer: 0 };
            }

            if (scroll.current.follows) {
                live.current.onMove(-e.deltaX);
            }

            clearTimeout(scroll.current.timer);
            scroll.current.timer = window.setTimeout(end, QUIET);
        };

        el.addEventListener('wheel', onWheel, { passive: false });

        return () => {
            cancel();
            el.removeEventListener('wheel', onWheel);
        };
    }, []);

    return cancel;
}
