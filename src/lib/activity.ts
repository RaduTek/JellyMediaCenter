import { useSyncExternalStore } from 'react';

const listeners = new Set<() => void>();

const isActive = () => !document.hidden && document.hasFocus();
let active = isActive();

function update() {
    const next = isActive();

    if (next === active) {
        return;
    }

    active = next;

    if (active) {
        delete document.documentElement.dataset.idle;
    } else {
        document.documentElement.dataset.idle = '';
    }

    listeners.forEach((listener) => listener());
}

/** Tracks whether the window is visible and focused, pausing ambient animations when it is not. */
export function watchActivity() {
    if (!active) {
        document.documentElement.dataset.idle = '';
    }

    document.addEventListener('visibilitychange', update);
    window.addEventListener('blur', update);
    window.addEventListener('focus', update);
}

function subscribe(listener: () => void) {
    listeners.add(listener);

    return () => void listeners.delete(listener);
}

const getActive = () => active;

export const useActive = () => useSyncExternalStore(subscribe, getActive);
