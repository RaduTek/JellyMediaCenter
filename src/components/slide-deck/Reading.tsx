import { useLayoutEffect, useRef, useState } from 'react';
import { DIRS } from '../../input/focus';
import { unit } from '../../lib/unit';

/**
 * Running text. Takes the focus only when there is more of it than fits, and then scrolls with up
 * and down.
 */
export function Reading({ text }: { text: string }) {
    const box = useRef<HTMLDivElement>(null);
    const [long, setLong] = useState(false);

    useLayoutEffect(() => {
        const el = box.current!;
        const measure = () => setLong(el.scrollHeight > el.clientHeight + 2);
        const watch = new ResizeObserver(measure);
        watch.observe(el);
        measure();

        return () => watch.disconnect();
    }, [text]);

    const onKeyDown = (e: React.KeyboardEvent) => {
        const dir = DIRS[e.key];
        const el = box.current!;

        /** How much text there is still to come in that direction. */
        let room = 0;

        if (dir === 'up') {
            room = el.scrollTop;
        } else if (dir === 'down') {
            room = el.scrollHeight - el.clientHeight - el.scrollTop;
        }

        if (dir === 'down') {
            e.preventDefault();
        }

        if (room < 2) {
            return;
        }

        e.preventDefault();
        const by = 105 * unit();
        el.scrollBy({ top: dir === 'up' ? -by : by, behavior: 'smooth' });
    };

    return (
        <div
            className="deck-scroll deck-text"
            ref={box}
            data-nav={long || undefined}
            tabIndex={long ? 0 : undefined}
            onKeyDown={onKeyDown}
        >
            {text}
        </div>
    );
}
