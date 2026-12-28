import { RefObject, useEffect, useLayoutEffect, useRef } from 'react';
import { DIRS } from '../../input/focus';
import { still } from '../../lib/motion';
import { sound } from '../../lib/sound';
import { unit } from '../../lib/unit';

/** The original's slide animation: most of the way in 0.3 s, the last bit until 0.7 s. */
const slideIn = (way: number, fade: boolean) =>
    [
        {
            translate: `${way * 202 * unit()}px`,
            ...(fade && { opacity: 0 }),
            easing: 'cubic-bezier(.37, 0, .63, 1)',
        },
        {
            translate: `${way * 10 * unit()}px`,
            ...(fade && { opacity: 1 }),
            easing: 'cubic-bezier(.1, .7, .3, 1)',
            offset: 0.43,
        },
        { translate: '0px', ...(fade && { opacity: 1 }) },
    ] as Keyframe[];

interface Slides {
    /** Everything that belongs to the deck; swipes on it turn the slides. */
    card: RefObject<HTMLElement | null>;
    /** The part that changes from slide to slide. */
    body: RefObject<HTMLElement | null>;
    count: number;
    at: number;
    onTurn: (to: number) => void;
    /** Selects something on the new slide when what was selected is gone. */
    land: () => void;
}

/**
 * Going from slide to slide: with left and right, sideways swipes and the titles, which slide along
 * in "strip".
 */
export function useSlides({ card, body, count, at, onTurn, land }: Slides) {
    const strip = useRef<HTMLDivElement>(null);
    const shown = useRef(at);

    // The chosen title always starts at the same place.
    const place = () => {
        if (!strip.current) {
            return;
        }

        // The first title is already at 0; skip reading offsetLeft to avoid a forced layout.
        if (shown.current === 0) {
            strip.current.style.transform = '';

            return;
        }

        // The size watcher may still call once after the deck is gone.
        const title = strip.current.children[shown.current] as HTMLElement | undefined;

        if (title) {
            const x = -title.offsetLeft / unit();
            strip.current.style.transform = `translateX(calc(${x} * var(--u)))`;
        }
    };

    useLayoutEffect(() => {
        const way = Math.sign(at - shown.current);
        shown.current = at;
        place();

        if (!way) {
            return;
        }

        // Lines of the previous slide are gone; continue on the new one.
        const focused = document.activeElement;

        if (focused === card.current || !card.current!.contains(focused)) {
            land();
        }

        if (still()) {
            return;
        }

        strip.current!.animate(slideIn(way, false), 700);
        body.current!.animate(slideIn(way, true), 700);
    }, [at, count]);

    useEffect(() => {
        const watch = new ResizeObserver(place);
        watch.observe(strip.current!);

        return () => watch.disconnect();
    }, []);

    const turn = (to: number) => {
        if (to === at || to < 0 || to >= count) {
            return;
        }

        void sound('move');
        onTurn(to);
    };

    const live = useRef(turn);
    live.current = turn;
    const now = useRef(at);
    now.current = at;

    // Sideways swipes turn to the next slide; up and down scrolls the slide natively.
    useEffect(() => {
        const el = card.current!;
        let start: { x: number; y: number } | null = null;
        let sum = 0;
        let quiet = 0;

        const down = (e: PointerEvent) => {
            start = e.pointerType === 'mouse' ? null : { x: e.clientX, y: e.clientY };
        };

        const move = (e: PointerEvent) => {
            if (!start) {
                return;
            }

            const dx = start.x - e.clientX;
            const dy = start.y - e.clientY;
            const short = Math.abs(dx) < 50 * unit();
            const steep = Math.abs(dx) < Math.abs(dy) * 1.5;

            if (short || steep) {
                return;
            }

            start = null;

            // The finger may still be on a line; that is not a tap on it.
            const swallow = (c: Event) => {
                c.preventDefault();
                c.stopPropagation();
            };

            const letGo = () => {
                setTimeout(() => el.removeEventListener('click', swallow, true), 60);
            };

            el.addEventListener('click', swallow, { capture: true, once: true });
            el.addEventListener('pointerup', letGo, { once: true });

            live.current(now.current + Math.sign(dx));
        };

        const wheel = (e: WheelEvent) => {
            if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) {
                return;
            }

            e.preventDefault();
            const fresh = e.timeStamp - quiet > 200;
            quiet = e.timeStamp;

            if (fresh) {
                sum = 0;
            }

            // One turn per swipe, however long its momentum lasts.
            if (Math.abs(sum) >= 60) {
                return;
            }

            sum += e.deltaX;

            if (Math.abs(sum) >= 60) {
                live.current(now.current + Math.sign(sum));
            }
        };

        el.addEventListener('pointerdown', down);
        el.addEventListener('pointermove', move);
        el.addEventListener('wheel', wheel, { passive: false });

        return () => {
            el.removeEventListener('pointerdown', down);
            el.removeEventListener('pointermove', move);
            el.removeEventListener('wheel', wheel);
        };
    }, []);

    const onKeyDown = (e: React.KeyboardEvent) => {
        const dir = DIRS[e.key];

        if (dir !== 'left' && dir !== 'right') {
            return;
        }

        e.preventDefault();

        if (!e.repeat) {
            turn(at + (dir === 'left' ? -1 : 1));
        }
    };

    return { strip, turn, onKeyDown };
}
