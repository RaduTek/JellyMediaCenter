import { useLayoutEffect, useRef } from 'react';
import { still } from '../../lib/motion';
import { unit } from '../../lib/unit';
import { FLIGHT, TRAVEL } from './travel';

/** One tab's contents; "away" is the way the tabs went when it was left. */
export function Layer(p: { away: number; onGone: () => void; children: React.ReactNode }) {
    const box = useRef<HTMLDivElement>(null);
    const flight = useRef<Animation>(undefined);
    const gone = useRef(p.onGone);
    gone.current = p.onGone;

    useLayoutEffect(() => {
        const el = box.current!;

        if (!p.away && !flight.current) {
            return;
        }

        // Returning to a tab that is still on its way out turns it around where it is.
        const { translate, opacity } = getComputedStyle(el);
        const from = { translate: translate === 'none' ? '0px' : translate, opacity };
        flight.current?.cancel();

        const to = p.away
            ? { translate: `${-p.away * FLIGHT * unit()}px`, opacity: 0 }
            : { translate: '0px', opacity: 1 };

        const a = el.animate([from, to], {
            ...TRAVEL,
            duration: still() ? 0 : TRAVEL.duration,
            fill: p.away ? 'forwards' : 'none',
        });

        if (p.away) {
            a.onfinish = () => gone.current();
        }

        flight.current = a;
    }, [p.away]);

    return (
        <div className="lib-layer" ref={box} inert={!!p.away}>
            {p.children}
        </div>
    );
}
