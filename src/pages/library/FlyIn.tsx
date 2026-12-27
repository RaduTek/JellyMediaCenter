import { useContext, useLayoutEffect, useRef } from 'react';
import { still } from '../../lib/motion';
import { unit } from '../../lib/unit';
import { FLIGHT, TRAVEL, Way } from './travel';

/** Contents of a tab fly in from the side the tabs come from, once they are loaded. */
export function FlyIn(p: { children: React.ReactNode }) {
    const way = useContext(Way);
    const box = useRef<HTMLDivElement>(null);

    useLayoutEffect(() => {
        if (!way || still()) {
            return;
        }

        const a = box.current!.animate(
            { translate: [`${way * FLIGHT * unit()}px`, '0px'], opacity: [0, 1] },
            TRAVEL,
        );

        return () => a.cancel();
        // Only on arrival.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <div className="lib-layer" ref={box}>
            {p.children}
        </div>
    );
}
