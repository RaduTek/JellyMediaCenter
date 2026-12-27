/**
 * Which kind of input is in use. The remote-control layout ("keys") shows no on-screen
 * controls; moving the mouse or touching the screen ("pointer") brings up the overlay, until a key
 * is pressed or the pointer has been left alone for a while.
 */
type Mode = 'keys' | 'pointer';
const root = document.documentElement;
root.dataset.input = 'keys';

/** How long the overlay stays after the last sign of the mouse or a finger. */
const OVERLAY_TIMEOUT = 8000;

const listeners = new Set<() => void>();

const set = (mode: Mode) => {
    if (root.dataset.input === mode) {
        return;
    }

    root.dataset.input = mode;
    listeners.forEach((l) => l());
};

export const usingKeys = () => root.dataset.input === 'keys';

export function onModeChange(l: () => void) {
    listeners.add(l);

    return () => void listeners.delete(l);
}

let last = { x: -1, y: -1 };
let idle = 0;
let leaving = 0;
/** A mouse button or finger is down. */
let pressed = false;
/** The pointer used last is a finger. */
let touch = false;

export const byTouch = () => touch;

/** The overlay was on the screen when the press under way, or the last one, began. */
let shownAtPress = false;

export const overlayAtPress = () => shownAtPress;

/** Where the last press was, in screen coordinates. */
let pressAt = { x: -1, y: -1 };
/** The same for the press that put the overlay away, as long as that lasts. */
let hiddenAt: { x: number; y: number } | null = null;

/** A hand on the mouse is never quite still, which must not bring the overlay straight back. */
export const trembles = (e: { screenX: number; screenY: number }) =>
    !!hiddenAt && Math.hypot(e.screenX - hiddenAt.x, e.screenY - hiddenAt.y) < 12;

/** Whether it can be seen; the player also puts it away when the pointer is idle. */
function overlayShown() {
    const idles = 'idle' in root.dataset && !!document.querySelector('.app.video');

    return !usingKeys() && !idles;
}

/** Put off the return to the remote-control layout. */
const stay = () => {
    clearTimeout(leaving);

    if (usingKeys()) {
        return;
    }

    leaving = window.setTimeout(() => {
        if (pressed) {
            stay();
        } else {
            set('keys');
        }
    }, OVERLAY_TIMEOUT);
};

const awake = () => {
    hiddenAt = null;
    delete root.dataset.idle;
    clearTimeout(idle);

    idle = window.setTimeout(() => {
        root.dataset.idle = '';
    }, 4000);

    stay();
};

/**
 * True only when the pointer really travelled; browsers also fire moves when content shifts under
 * it.
 */
export function pointerMoved(e: MouseEvent) {
    if (trembles(e)) {
        return false;
    }

    const moved =
        last.x >= 0 && (Math.abs(e.screenX - last.x) > 1 || Math.abs(e.screenY - last.y) > 1);

    if (moved || last.x < 0) {
        last = { x: e.screenX, y: e.screenY };
    }

    return moved;
}

export function watchInput() {
    const key = (e: KeyboardEvent) => {
        if (['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) {
            return;
        }

        // Typing in a text box does not mean the mouse was put down.
        if (e.target instanceof HTMLInputElement && e.key.length === 1) {
            return;
        }

        set('keys');
        awake();
    };

    const kind = (e: PointerEvent) => {
        touch = e.pointerType === 'touch';
    };

    /**
     * A finger is on something that can be swiped ("data-swipe"). It should not bring up the
     * overlay before it is lifted.
     */
    let putOff = false;

    const down = (e: PointerEvent) => {
        kind(e);
        shownAtPress = overlayShown();
        pressAt = { x: e.screenX, y: e.screenY };
        pressed = true;

        const swipes = e.pointerType !== 'mouse' && !!(e.target as Element).closest('[data-swipe]');
        putOff = swipes && !shownAtPress;

        if (!putOff) {
            showOverlay();
        }
    };

    const up = () => {
        pressed = false;

        if (putOff) {
            putOff = false;
            showOverlay();
        }

        stay();
    };

    window.addEventListener('keydown', key, true);
    window.addEventListener('pointerdown', down, true);
    window.addEventListener('pointermove', kind, true);
    window.addEventListener('pointerup', up, true);
    window.addEventListener('pointercancel', up, true);
    // Scrolling does not bring up the overlay, but keeps it.
    window.addEventListener('wheel', stay, { capture: true, passive: true });

    return () => {
        clearTimeout(leaving);
        window.removeEventListener('keydown', key, true);
        window.removeEventListener('pointerdown', down, true);
        window.removeEventListener('pointermove', kind, true);
        window.removeEventListener('pointerup', up, true);
        window.removeEventListener('pointercancel', up, true);
        window.removeEventListener('wheel', stay, true);
    };
}

export const showOverlay = () => {
    set('pointer');
    awake();
};

/** Puts it away until the pointer is really moved, or pressed again. */
export function hideOverlay() {
    set('keys');
    hiddenAt = pressAt;
}
