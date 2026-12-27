import { DIRS } from './focus';

/** Time between two steps while a navigation key is held: five items per second. */
const INTERVAL = 200;

const PAGES = ['PageUp', 'PageDown'];

/** Whether left and right go from item to item here. */
function movesSelection(e: KeyboardEvent) {
    const typing = e.target instanceof HTMLInputElement;
    const watching = location.hash.startsWith('#/playing');
    const menu = document.querySelector('[data-modal]');

    // In the player they jump through what is playing, unless one of its menus is open.
    return !typing && (!watching || !!menu);
}

function navigates(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey || e.altKey) {
        return false;
    }

    const dir = DIRS[e.key];

    if (dir === 'left' || dir === 'right') {
        return movesSelection(e);
    }

    return !!dir || PAGES.includes(e.key);
}

/**
 * Keyboards repeat a held key some thirty times per second. Lets through only as many as the
 * selection should make steps. Call it before anything else listens for keys.
 */
export function limitKeyRepeat() {
    let due = 0;

    const onKey = (e: KeyboardEvent) => {
        if (!navigates(e)) {
            return;
        }

        const now = performance.now();

        if (!e.repeat) {
            due = now + INTERVAL;

            return;
        }

        if (now < due) {
            e.preventDefault();
            e.stopImmediatePropagation();

            return;
        }

        // Counted from when it was due, as the keyboard is always a little late. After a pause it
        // starts afresh instead of catching up.
        const late = now - due;
        due = late < INTERVAL ? due + INTERVAL : now + INTERVAL;
    };

    window.addEventListener('keydown', onKey, true);
}
