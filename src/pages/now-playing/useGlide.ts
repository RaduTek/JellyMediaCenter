import { RefObject, useLayoutEffect, useRef } from 'react';
import { still } from '../../lib/motion';
import { usePlayer } from '../../player/usePlayer';

const DURATION = 350;

/**
 * Lets the seek bar glide after skipping back or forward. `--behind` is how far it still is from
 * where it belongs, as a part of its width, and runs out to nothing. That way playback can go on
 * meanwhile, and another skip starts from where the bar is seen at that moment.
 */
export function useGlide(bar: RefObject<HTMLElement | null>, now: number) {
    const { act, acts } = usePlayer();
    const last = useRef({ now, acts });
    const glide = useRef<Animation | null>(null);

    useLayoutEffect(() => {
        const before = last.current;
        last.current = { now, acts };

        const skipped = acts !== before.acts && (act === 'rewind' || act === 'forward');

        if (!skipped || !bar.current || still()) {
            return;
        }

        const left = Number(getComputedStyle(bar.current).getPropertyValue('--behind')) || 0;
        const behind = before.now + left - now;

        glide.current?.cancel();

        glide.current = bar.current.animate([{ '--behind': behind }, { '--behind': 0 }], {
            duration: DURATION,
            easing: 'ease-out',
        });
    }, [now, act, acts]);

    /** Ends it at once, for when the thumb is taken hold of. */
    return () => glide.current?.cancel();
}
