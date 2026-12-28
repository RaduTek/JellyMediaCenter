import { useLayoutEffect, useRef } from 'react';
import { playTracks, sCurve, Tracks } from '../../lib/keyframes';
import { still } from '../../lib/motion';

/**
 * WaitCursor.Show from Microsoft.MediaCenter.Shell: hidden for half a second so brief loads never
 * flash it, then pops in with an overshoot while fading along an SCurve.
 */
const SHOW: Tracks = {
    opacity: [
        [0, 0],
        [0.5, 0, sCurve()],
        [0.9, 1],
    ],
    scale: [
        [0, 0],
        [0.5, 0],
        [0.7, 1.3],
        [0.9, 1],
    ],
};

/** The Windows Media Center wait cursor, centred on the screen while something is loading. */
export function Throbber() {
    const ref = useRef<HTMLDivElement>(null);

    useLayoutEffect(() => {
        if (still()) {
            return;
        }

        const animation = playTracks(ref.current!, SHOW);

        return () => animation.cancel();
    }, []);

    return <div className="throbber" ref={ref} role="status" aria-label="Loading" />;
}
