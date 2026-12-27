import { RefObject, useEffect, useState } from 'react';
import { LIST } from '../../icons';

/** For the mouse only; with keys the list follows the selection. */
export function ScrollArrows(p: { list: RefObject<HTMLDivElement | null>; count: number }) {
    const { list, count } = p;
    const [ends, setEnds] = useState({ top: true, bottom: true });

    useEffect(() => {
        const box = list.current!;

        const measure = () => {
            const left = box.scrollHeight - box.clientHeight - box.scrollTop;
            setEnds({ top: box.scrollTop < 2, bottom: left < 2 });
        };

        measure();
        box.addEventListener('scroll', measure);
        window.addEventListener('resize', measure);

        return () => {
            box.removeEventListener('scroll', measure);
            window.removeEventListener('resize', measure);
        };
    }, [list, count]);

    const turn = (pages: 1 | -1) => {
        const box = list.current!;
        box.scrollBy({ top: pages * box.clientHeight, behavior: 'smooth' });
    };

    return (
        <div className="scroll-arrows">
            <button
                tabIndex={-1}
                aria-label="Scroll up"
                disabled={ends.top}
                onClick={() => turn(-1)}
            >
                <LIST.scrollUp aria-hidden />
            </button>
            <button
                tabIndex={-1}
                aria-label="Scroll down"
                disabled={ends.bottom}
                onClick={() => turn(1)}
            >
                <LIST.scrollDown aria-hidden />
            </button>
        </div>
    );
}
