import { RefObject } from 'react';
import { DECK } from '../../icons';
import { Slide } from './types';

/** The names of all slides, the current one large and in front, and arrows to turn them. */
export function SlideTitles({
    strip,
    slides,
    at,
    onTurn,
}: {
    strip: RefObject<HTMLDivElement | null>;
    slides: Slide[];
    at: number;
    onTurn: (to: number) => void;
}) {
    return (
        <>
            <div className="deck-titles">
                <div ref={strip}>
                    {slides.map((s, i) => (
                        <button
                            key={s.title}
                            tabIndex={-1}
                            className={i === at ? 'active' : ''}
                            onClick={() => onTurn(i)}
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
                        onClick={() => onTurn(at + d)}
                    >
                        {d < 0 ? <DECK.previous aria-hidden /> : <DECK.next aria-hidden />}
                    </button>
                ))}
            </div>
        </>
    );
}
