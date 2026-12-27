import { sound } from '../lib/sound';

export type Dir = 'left' | 'right' | 'up' | 'down';

export const DIRS: Record<string, Dir> = {
    ArrowLeft: 'left',
    ArrowRight: 'right',
    ArrowUp: 'up',
    ArrowDown: 'down',
};

/** How far one box lies ahead of another in a direction. */
function distance(dir: Dir, from: DOMRect, to: DOMRect) {
    switch (dir) {
        case 'left':
            return from.left - to.right;
        case 'right':
            return to.left - from.right;
        case 'up':
            return from.top - to.bottom;
        case 'down':
            return to.top - from.bottom;
    }
}

/** Move focus to the nearest [data-nav] element in a direction. */
export function moveFocus(dir: Dir) {
    const root: ParentNode = document.querySelector('[data-modal]') ?? document;
    const all = [...root.querySelectorAll<HTMLElement>('[data-nav]:not(:disabled, [inert] *)')];
    const from = document.activeElement as HTMLElement | null;

    if (!from || !all.includes(from)) {
        const first = root.querySelector<HTMLElement>('[data-autofocus]') ?? all[0];
        first?.focus({ preventScroll: true });

        return;
    }

    const a = from.getBoundingClientRect();
    const horizontal = dir === 'left' || dir === 'right';
    let best: HTMLElement | null = null;
    let bestScore = Infinity;

    for (const el of all) {
        if (el === from) {
            continue;
        }

        const b = el.getBoundingClientRect();

        if (!b.width || !b.height) {
            continue;
        }

        const ahead = distance(dir, a, b);

        if (ahead < -4) {
            continue;
        }

        // Gap between the two boxes across the direction of travel; zero when they overlap.
        const aside = horizontal
            ? Math.max(0, b.top - a.bottom, a.top - b.bottom)
            : Math.max(0, b.left - a.right, a.left - b.right);

        const offCentre = horizontal
            ? Math.abs(a.top + a.height / 2 - b.top - b.height / 2)
            : Math.abs(a.left + a.width / 2 - b.left - b.width / 2);

        const score = ahead + aside * 3 + offCentre * 0.2;

        if (score < bestScore) {
            best = el;
            bestScore = score;
        }
    }

    // Entering a group of controls from outside lands on its current one.
    const group = best?.closest('[data-group]');

    if (group && !group.contains(from)) {
        best = group.querySelector<HTMLElement>('[data-current]') ?? best;
    }

    if (best) {
        best.focus({ preventScroll: true });
        best.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
        void sound('move');
    }
}

/** Move a page up or down in the list that holds the focus. Tells whether there was one. */
export function pageFocus(by: 1 | -1) {
    const from = document.activeElement as HTMLElement | null;
    const list = from?.parentElement?.closest<HTMLElement>('.list, .deck-scroll');

    if (!from || !list) {
        return false;
    }

    const all = [...list.querySelectorAll<HTMLElement>('[data-nav]')];
    const at = all.indexOf(from);
    const page = Math.max(1, Math.floor(list.clientHeight / from.offsetHeight) - 1);
    const to = all[Math.max(0, Math.min(all.length - 1, at + by * page))];

    if (to === from) {
        return true;
    }

    to.focus({ preventScroll: true });
    to.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    void sound('move');

    return true;
}
