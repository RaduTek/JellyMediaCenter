import { useLayoutEffect, useRef } from 'react';
import { playTracks } from '../../lib/keyframes';
import { LAUNCH } from './launch';
import { SLIDES } from './slides';

/** The pictures that fly in before the carousel is there. */
export function Arrival() {
    const root = useRef<HTMLDivElement>(null);

    useLayoutEffect(() => {
        const pictures = root.current!.children;
        const animations = LAUNCH.map(({ tracks }, i) => playTracks(pictures[i], tracks));

        return () => animations.forEach((a) => a.cancel());
    }, []);

    return (
        <div className="welcome-launch" ref={root} aria-hidden>
            {LAUNCH.map(({ slide }, i) => (
                <img
                    key={slide}
                    src={SLIDES[slide].picture}
                    alt=""
                    style={{ zIndex: LAUNCH.length - i }}
                />
            ))}
        </div>
    );
}
