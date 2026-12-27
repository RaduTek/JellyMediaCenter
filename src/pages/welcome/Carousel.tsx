import { useEffect, useRef, useState } from 'react';
import { DECK } from '../../icons';
import { DIRS } from '../../input/focus';
import { gestures } from '../../input/gestures';
import { mod } from '../../lib/math';
import { sound } from '../../lib/sound';
import { u, unit } from '../../lib/unit';
import { SLIDES } from './slides';

/** From the middle of one picture to the middle of the next: they are 572 wide and overlap. */
const PITCH = 507;

/** Pictures on either side of the selected one; enough for the widest of screens. */
const BESIDE = 3;

/** How far a picture has to be dragged to give way to the next one, as a part of the pitch. */
const ENOUGH = 0.15;

/** A flick this fast turns to the next picture however short it is, in CSS pixels per second. */
const FLICK = 300;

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

        const follow = (distance: number) => {
            travelled = distance;
            track.style.translate = `${-distance}px`;
        };

        const handlers = {
            begin: () => {
                track.dataset.dragged = '';
                follow(0);
            },
            move: (_axis: 'x' | 'y', distance: number) => follow(distance),
            end: (_axis: 'x' | 'y', velocity: number) => {
                const stops = travelled / (PITCH * unit());
                const far = Math.abs(stops) > ENOUGH || Math.abs(velocity) > FLICK;
                delete track.dataset.dragged;
                follow(0);

                if (far) {
                    live.current(Math.sign(stops) * Math.max(1, Math.round(Math.abs(stops))));
                }
            },
            notch: (_axis: 'x' | 'y', dir: 1 | -1) => live.current(dir),
        };

        return gestures(el, handlers, { sideways: true });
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

    const pictures = Array.from({ length: 2 * BESIDE + 1 }, (_, i) => {
        const place = at - BESIDE + i;

        return (
            <img
                key={place}
                src={SLIDES[mod(place, SLIDES.length)].picture}
                alt=""
                draggable={false}
                data-tap
                data-current={place === at || undefined}
                style={{ transform: `translateX(${u((place - at) * PITCH)})` }}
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
