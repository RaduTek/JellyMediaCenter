import { useLayoutEffect, useRef, useState } from 'react';
import { DECK } from '../../icons';
import { memory } from '../../lib/memory';
import { still } from '../../lib/motion';
import { back } from '../../lib/router';
import { screenSize } from '../../lib/screen';
import { SlideTitles } from './SlideTitles';
import { Deck, Showing } from './types';
import { useSlides } from './useSlides';

const USUAL = '.deck-commands [data-autofocus]';

/**
 * Details of an album or a video on a card in front of the page they were opened from. After
 * SlideDeck.Details.mcml and its slides: the heading, commands and picture belong to the whole
 * deck, only the lower part changes from slide to slide. Measures are the original's, in "u".
 */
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
    const body = useRef<HTMLDivElement>(null);
    const slot = `deck.${id}`;
    const [chosen, setChosen] = useState(memory.get(slot) ?? 0);
    const at = Math.min(chosen, slides.length - 1);
    const closed = useRef(onClosed);
    closed.current = onClosed;

    // The card fades in tilted slightly towards the floor and turns to face the viewer. It leaves
    // by coming closer and fading.
    const pose = useRef({ transform: 'none', opacity: '1' });

    useLayoutEffect(() => {
        const el = card.current!;
        const perspective = 1.95 * (screenSize.height || el.offsetHeight);

        const turned = (degrees: number) => ({
            transform: `perspective(${perspective}px) rotateX(${degrees}deg)`,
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

        if (open && !still()) {
            el.dataset.entering = '';
        }

        const a = open ? arrive() : leave();

        if (open) {
            a.onfinish = () => {
                delete el.dataset.entering;
            };
        } else {
            a.onfinish = () => closed.current();
        }

        return () => {
            delete el.dataset.entering;
            // Closed while still turning: leave from there.
            const { transform, opacity } = getComputedStyle(el);
            pose.current = { transform, opacity };
            a.cancel();
        };
    }, [open]);

    // The last command is the usual one, right above the slide. Commands may still change when
    // fresh data arrives (a resume point, say); stay with the last one then.
    const usual = commands.at(-1)?.id;

    useLayoutEffect(() => {
        if (!open || !usual || body.current!.contains(document.activeElement)) {
            return;
        }

        const command = card.current!.querySelector<HTMLElement>(USUAL);
        command?.focus({ preventScroll: true });
    }, [open, usual]);

    const land = () => {
        const to =
            body.current!.querySelector<HTMLElement>('[data-nav]') ??
            card.current!.querySelector<HTMLElement>(USUAL);

        to?.focus({ preventScroll: true });
    };

    const onTurn = (to: number) => {
        memory.set(slot, to);
        setChosen(to);
    };

    const count = slides.length;
    const { strip, turn, onKeyDown } = useSlides({ card, body, count, at, onTurn, land });

    return (
        <div
            className="deck"
            inert={!open}
            onKeyDown={onKeyDown}
            role="dialog"
            aria-label={heading?.[0]}
        >
            <div className="deck-away" data-tap onClick={back} />
            <div className="deck-card" ref={card}>
                <div className="deck-sheet" />
                <SlideTitles strip={strip} slides={slides} at={at} onTurn={turn} />
                <div className="deck-heading">
                    <strong>{heading?.[0]}</strong>
                    {heading?.[1] && <span>{heading[1]}</span>}
                    {heading?.[2] && <small>{heading[2]}</small>}
                </div>
                <div className="deck-commands">
                    {commands.map((c) => {
                        const Icon = DECK[c.icon];

                        return (
                            <button
                                key={c.id}
                                data-nav
                                data-autofocus={c.id === usual || undefined}
                                onClick={c.run}
                            >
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
