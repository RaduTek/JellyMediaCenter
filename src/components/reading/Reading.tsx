import { useEffect, useRef } from 'react';
import { unit } from '../../lib/unit';

/** How far an arrow key scrolls, in pixels of the original. */
const STEP = 90;
/** The part of its height that Page Up and Page Down scroll. */
const PAGE = 0.85;

/** Text that may be longer than the screen. The keys scroll it, and leave it at its ends. */
export function Reading({ label, children }: { label: string; children: React.ReactNode }) {
    const root = useRef<HTMLDivElement>(null);

    useEffect(() => root.current!.focus({ preventScroll: true }), []);

    const onKeyDown = (e: React.KeyboardEvent) => {
        const el = root.current!;

        const steps: Record<string, number> = {
            ArrowUp: -STEP * unit(),
            ArrowDown: STEP * unit(),
            PageUp: -PAGE * el.clientHeight,
            PageDown: PAGE * el.clientHeight,
        };

        const by = steps[e.key];

        if (!by || e.ctrlKey || e.altKey || e.metaKey) {
            return;
        }

        const end = el.scrollHeight - el.clientHeight;
        const done = by < 0 ? el.scrollTop <= 1 : el.scrollTop >= end - 1;

        if (!done) {
            e.preventDefault();
            el.scrollBy({ top: by, behavior: 'smooth' });
        }
    };

    // A click only selects it, and is not to sound like more.
    return (
        <div
            className="reading"
            ref={root}
            role="region"
            aria-label={label}
            tabIndex={0}
            data-nav
            data-still
            data-autofocus
            onKeyDown={onKeyDown}
            onClick={(e) => e.preventDefault()}
        >
            {children}
        </div>
    );
}
