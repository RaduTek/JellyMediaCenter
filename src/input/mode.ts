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

    const down = (e: PointerEvent) => {
        kind(e);
        pressed = true;
        set('pointer');
        awake();
    };

    const up = () => {
        pressed = false;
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
