import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { DECK } from '../../icons';
import { DIRS } from '../../input/focus';
import { memory } from '../../lib/memory';
import { still } from '../../lib/motion';
import { back } from '../../lib/router';
import { sound } from '../../lib/sound';
import { unit } from '../../lib/unit';
import { Deck, Showing } from './types';

/**
 * Details of an album or a video on a card in front of the page they were opened from. After
 * SlideDeck.Details.mcml and its slides: the heading, commands and picture belong to the whole
 * deck, only the lower part changes from slide to slide. Measures are the original's, in "u".
 */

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

export function SlideDeck({
    id,
    heading,
    picture,
    commands,
    slides,
    error,
    open,
    onClosed,
}: Deck & Showing) {
    const card = useRef<HTMLDivElement>(null);
    const strip = useRef<HTMLDivElement>(null);
    const body = useRef<HTMLDivElement>(null);
    const slot = `deck.${id}`;
    const [chosen, setChosen] = useState(memory.get(slot) ?? 0);
    const at = Math.min(chosen, slides.length - 1);
    const shown = useRef(at);
    const closed = useRef(onClosed);
    closed.current = onClosed;

    // The card fades in tilted slightly towards the floor and turns to face the viewer. It leaves
    // by coming closer and fading.
    const pose = useRef({ transform: 'none', opacity: '1' });

    useLayoutEffect(() => {
        const el = card.current!;

        const turned = (degrees: number) => ({
            transform: `perspective(${1.95 * el.offsetHeight}px) rotateX(${degrees}deg)`,
        });

        const arrive = () =>
            el.animate([{ ...turned(-30), opacity: 0 }, { opacity: 1, offset: 0.4 }, turned(0)], {
                duration: still() ? 0 : 450,
                easing: 'cubic-bezier(.25, .4, .3, 1)',
                fill: 'backwards',
            });

        const leave = () =>
            el.animate([pose.current, { opacity: 0, transform: 'scale(1.16)' }], {
                duration: still() ? 0 : 240,
                easing: 'cubic-bezier(.15, .7, .2, 1)',
                fill: 'both',
            });

        const a = open ? arrive() : leave();

        if (!open) {
            a.onfinish = () => closed.current();
        }

        return () => {
            // Closed while still turning: leave from there.
            const { transform, opacity } = getComputedStyle(el);
            pose.current = { transform, opacity };
            a.cancel();
        };
    }, [open]);

    // Commands may still change when fresh data arrives (a resume point, say); stay with the first
    // one then.
    const first = commands[0]?.id;

    useLayoutEffect(() => {
        if (!open || !first || body.current!.contains(document.activeElement)) {
            return;
        }

        const command = card.current!.querySelector<HTMLElement>('.deck-commands button');
        command?.focus({ preventScroll: true });
    }, [open, first]);

    // The chosen title always starts at the same place.
    const place = () => {
        // The size watcher may still call once after the deck is gone.
        const title = strip.current?.children[shown.current] as HTMLElement | undefined;

        if (title) {
            const x = -title.offsetLeft / unit();
            strip.current!.style.transform = `translateX(calc(${x} * var(--u)))`;
        }
    };

    useLayoutEffect(() => {
        const way = Math.sign(at - shown.current);
        shown.current = at;
        place();

        if (!way) {
            return;
        }

        // Lines of the previous slide are gone; continue at the top of the new one, or on the
        // commands.
        const focused = document.activeElement;

        if (focused === document.body || !card.current!.contains(focused)) {
            const to =
                body.current!.querySelector<HTMLElement>('[data-nav]') ??
                card.current!.querySelector<HTMLElement>('.deck-commands button');

            to?.focus({ preventScroll: true });
        }

        if (still()) {
            return;
        }

        strip.current!.animate(slideIn(way, false), 700);
        body.current!.animate(slideIn(way, true), 700);
    }, [at, slides.length]);

    useEffect(() => {
        const watch = new ResizeObserver(place);
        watch.observe(strip.current!);

        return () => watch.disconnect();
    }, []);

    const turn = (to: number) => {
        if (to === at || to < 0 || to >= slides.length) {
            return;
        }

        void sound('move');
        memory.set(slot, to);
        setChosen(to);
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

    return (
        <div
            className="deck"
            inert={!open}
            onKeyDown={onKeyDown}
            role="dialog"
            aria-label={heading?.[0]}
        >
            <div className="deck-away" onClick={back} />
            <div className="deck-card" ref={card}>
                <div className="deck-sheet" />
                <div className="deck-titles">
                    <div ref={strip}>
                        {slides.map((s, i) => (
                            <button
                                key={s.title}
                                tabIndex={-1}
                                className={i === at ? 'active' : ''}
                                onClick={() => turn(i)}
                            >
                                {s.title}
                            </button>
                        ))}
                    </div>
                </div>
                <div className="deck-turn">
                    {[-1, 1].map((d) => (
                        <button
                            key={d}
                            tabIndex={-1}
                            disabled={!slides[at + d]}
                            aria-label={d < 0 ? 'Previous' : 'Next'}
                            onClick={() => turn(at + d)}
                        >
                            {d < 0 ? <DECK.previous aria-hidden /> : <DECK.next aria-hidden />}
                        </button>
                    ))}
                </div>
                <div className="deck-heading">
                    <strong>{heading?.[0]}</strong>
                    {heading?.[1] && <span>{heading[1]}</span>}
                    {heading?.[2] && <small>{heading[2]}</small>}
                </div>
                <div className="deck-commands">
                    {commands.map((c) => {
                        const Icon = DECK[c.icon];

                        return (
                            <button key={c.id} data-nav onClick={c.run}>
                                <Icon aria-hidden />
                                {c.label}
                                {c.detail && <small>{c.detail}</small>}
                            </button>
                        );
                    })}
                </div>
                {picture && (
                    <div className={`deck-picture ${picture.shape}`}>
                        {picture.src ? <img src={picture.src} alt="" /> : <em>{heading?.[0]}</em>}
                    </div>
                )}
                <div className="deck-window">
                    <div className="deck-body" ref={body}>
                        {error ? <p>{error}</p> : <div key={at}>{slides[at]?.content}</div>}
                    </div>
                </div>
            </div>
        </div>
    );
}
