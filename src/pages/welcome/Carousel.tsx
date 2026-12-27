import { useEffect, useRef, useState } from 'react';
import { DECK } from '../../icons';
import { DIRS } from '../../input/focus';
import { gestures } from '../../input/gestures';
import { mod } from '../../lib/math';
import { answerTabs } from '../../lib/tabSteps';
import { sound } from '../../lib/sound';
import { u } from '../../lib/unit';
import { SLIDES } from './slides';

/**
 * From the middle of one picture to the middle of the next. They are 572 wide, and all but the
 * selected one are smaller. launch.ts brings the first ones to the same places.
 */
const PITCH = 507;
const WIDTH = 572;

/**
 * Pictures on either side of the selected one. They come and go at the ends, which has to stay out
 * of sight on the widest of screens, even while several are swiped past at once.
 */
const BESIDE = 6;

/** How far a picture has to be dragged to give way to the next one, as a part of the pitch. */
const ENOUGH = 0.15;

/** A flick this fast turns to the next picture however short it is, in CSS pixels per second. */
const FLICK = 300;

/** Milliseconds the pictures take to their places after a swipe. The same as in welcome.css. */
const SETTLE = 300;

/** Clicking around the pictures must not take the selection away from them. */
const keepFocus = (e: React.MouseEvent) => e.preventDefault();

/** The pictures go round without an end, so "at" counts on past the last one. */
export function Carousel({
    onMove,
    onContinue,
}: {
    /** It was used, or will be in a moment. */
    onMove: () => void;
    onContinue: () => void;
}) {
    const [at, setAt] = useState(0);
    const [selected, setSelected] = useState(true);
    const root = useRef<HTMLDivElement>(null);
    const view = useRef<HTMLButtonElement>(null);
    const { title, text } = SLIDES[mod(at, SLIDES.length)];

    const turn = (by: number) => {
        onMove();
        view.current?.focus({ preventScroll: true });
        setAt((now) => now + by);
        void sound('move');
    };

    const live = useRef(turn);
    live.current = turn;

    useEffect(() => {
        const el = root.current!;
        const track = el.querySelector<HTMLElement>('.welcome-track')!;
        let travelled = 0;
        /** What was still left to go when the pictures were caught on their way. */
        let ahead = 0;
        let settling = 0;

        /** In CSS pixels. Measured, because phones held upright have larger pictures. */
        const pitch = () => {
            const picture = track.children[BESIDE] as HTMLElement;

            return (picture.offsetWidth / WIDTH) * PITCH;
        };

        /** The closer a picture is to the middle, the larger and brighter it gets. */
        const place = (distance: number) => {
            const stops = distance / pitch();
            const pictures = [...track.children] as HTMLElement[];

            pictures.forEach((picture, i) => {
                const near = Math.max(0, 1 - Math.abs(i - BESIDE - stops));
                picture.style.setProperty('--near', `${near}`);
            });

            track.style.translate = `${-distance}px`;
            el.style.setProperty('--away', `${Math.min(1, Math.abs(stops) * 2)}`);
        };

        const follow = (distance: number) => {
            travelled = distance;
            place(ahead + distance);
        };

        /** How far the selected picture is from the middle right now. */
        const remaining = () => {
            const x = (target: Element) => parseFloat(getComputedStyle(target).translate) || 0;

            return -x(track) - x(track.children[BESIDE]);
        };

        const handlers = {
            begin: () => {
                clearTimeout(settling);
                ahead = remaining();
                delete track.dataset.settling;
                track.dataset.dragged = '';
                view.current?.focus({ preventScroll: true });
                follow(0);
            },
            move: (_axis: 'x' | 'y', distance: number) => follow(distance),
            end: (_axis: 'x' | 'y', velocity: number) => {
                const stops = travelled / pitch();
                const far = Math.abs(stops) > ENOUGH || Math.abs(velocity) > FLICK;
                delete track.dataset.dragged;
                track.dataset.settling = '';
                settling = window.setTimeout(() => delete track.dataset.settling, SETTLE);
                place(0);

                if (far) {
                    live.current(Math.sign(stops) * Math.max(1, Math.round(Math.abs(stops))));
                }
            },
            notch: (_axis: 'x' | 'y', dir: 1 | -1) => live.current(dir),
        };

        const unwatch = gestures(el, handlers, { sideways: true });

        return () => {
            clearTimeout(settling);
            unwatch();
        };
    }, []);

    // The shoulder buttons of a controller.
    useEffect(() => {
        answerTabs((by) => live.current(by));

        return () => answerTabs(null);
    }, []);

    const onKeyDown = (e: React.KeyboardEvent) => {
        const dir = DIRS[e.key];

        if (dir === 'left' || dir === 'right') {
            e.preventDefault();
            turn(dir === 'left' ? -1 : 1);
        }
    };

    // It also loses the focus with the whole window, but gets it back then.
    const onBlur = (e: React.FocusEvent) => setSelected(e.target === document.activeElement);

    const styleOf = (stops: number) => {
        const near = stops === 0 ? 1 : 0;

        return { translate: u(stops * PITCH), '--near': near } as React.CSSProperties;
    };

    const pictures = Array.from({ length: 2 * BESIDE + 1 }, (_, i) => {
        const place = at - BESIDE + i;

        return (
            <img
                key={place}
                src={SLIDES[mod(place, SLIDES.length)].picture}
                alt=""
                decoding="sync"
                draggable={false}
                data-tap
                style={styleOf(place - at)}
                onClick={() => turn(place - at)}
            />
        );
    });

    return (
        <div
            className={selected ? 'welcome-carousel' : 'welcome-carousel left'}
            ref={root}
            onMouseDown={keepFocus}
        >
            <div className="welcome-track" aria-hidden>
                {pictures}
            </div>
            <button
                className="welcome-view"
                ref={view}
                data-nav
                data-autofocus
                autoFocus
                aria-label={`${title}. ${text}`}
                onKeyDown={onKeyDown}
                onFocus={() => setSelected(true)}
                onBlur={onBlur}
                onClick={onContinue}
            />
            {selected && (
                <div className="welcome-words" key={at} aria-hidden>
                    <h1>{title}</h1>
                    <p>{text}</p>
                </div>
            )}
            <button
                className="welcome-turn"
                tabIndex={-1}
                aria-label="Previous"
                onClick={() => turn(-1)}
            >
                <DECK.previous />
            </button>
            <button
                className="welcome-turn"
                tabIndex={-1}
                aria-label="Next"
                onClick={() => turn(1)}
            >
                <DECK.next />
            </button>
        </div>
    );
}
