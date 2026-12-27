import { RefObject, useEffect, useRef } from 'react';
import { gestures } from '../../input/gestures';
import { clamp } from '../../lib/math';
import { still } from '../../lib/motion';

/** Towards the next song or the previous one. */
export type Way = 1 | -1;

interface Swipe {
    /** What takes the gesture, as wide as one cover. */
    box: RefObject<HTMLElement | null>;
    /** What moves: the covers side by side. */
    strip: RefObject<HTMLElement | null>;
    canGo: (way: Way) => boolean;
    /** The other cover is in place now, and has to be the one in the middle after this. */
    onGo: (way: Way) => void;
    onBegin: () => void;
    /** The covers have come to rest. */
    onEnd: () => void;
}

/** All distances are in covers, and speeds in covers per second. */
const FAR_ENOUGH = 0.4;
const FLICK = 1;
/** How much of the movement is left where there is no other cover. */
const RESISTANCE = 0.25;
/** Milliseconds to come to rest, over no distance and over a whole cover. */
const SETTLE = { least: 120, most: 350 };

const placed = (at: number) => `${-at * 100}%`;

/** Lets the covers follow a finger sideways, or two on a touchpad, by one cover at a time. */
export function useSwipe(options: Swipe) {
    const live = useRef(options);
    live.current = options;

    useEffect(() => {
        const box = options.box.current!;
        const strip = options.strip.current!;
        let settling: { animation: Animation; to: Way | 0 } | null = null;
        let active = false;
        let width = 1;
        let from = 0;
        /** Above zero the next cover comes into view, below it the previous one. */
        let at = 0;

        const place = (to: number) => {
            at = to;
            strip.style.translate = placed(at);
        };

        /** The cover that was slid to takes the middle, without anything being seen to move. */
        const arrive = () => {
            const { animation, to } = settling!;
            settling = null;

            if (to) {
                live.current.onGo(to);
            }

            animation.cancel();
        };

        const settle = (to: Way | 0) => {
            const { least, most } = SETTLE;
            const distance = Math.abs(to - at);

            const path = [{ translate: placed(at) }, { translate: placed(to) }];

            const animation = strip.animate(path, {
                duration: still() ? 0 : least + (most - least) * distance,
                easing: 'cubic-bezier(0.2, 0.6, 0.35, 1)',
                fill: 'forwards',
            });

            settling = { animation, to };
            place(0);

            animation.onfinish = () => {
                arrive();
                live.current.onEnd();
            };
        };

        const stop = gestures(
            box,
            {
                begin: (axis) => {
                    if (axis !== 'x') {
                        return;
                    }

                    active = true;
                    width = box.getBoundingClientRect().width;
                    from = 0;
                    live.current.onBegin();

                    // Takes hold of the covers where they are.
                    if (settling) {
                        const seen = parseFloat(getComputedStyle(strip).translate) || 0;
                        from = -seen / 100 - settling.to;
                        arrive();
                    }

                    place(from);
                },
                move: (_axis, travelled) => {
                    if (!active) {
                        return;
                    }

                    const to = clamp(from + travelled / width, -1, 1);
                    const free = live.current.canGo(to > 0 ? 1 : -1);
                    place(free ? to : to * RESISTANCE);
                },
                end: (_axis, velocity) => {
                    if (!active) {
                        return;
                    }

                    active = false;
                    const way = at > 0 ? 1 : -1;
                    const speed = (velocity / width) * way;
                    const wanted = speed > FLICK || (Math.abs(at) > FAR_ENOUGH && speed > -FLICK);
                    const goes = at !== 0 && wanted && live.current.canGo(way);
                    settle(goes ? way : 0);
                },
                notch: () => {},
            },
            { sideways: true },
        );

        return () => {
            stop();
            settling?.animation.cancel();
        };
    }, []);
}
