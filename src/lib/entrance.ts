import { useSyncExternalStore } from 'react';

/**
 * While the intro of the app is on the screen, the page behind it is hidden and waits with the
 * animation it enters with.
 */
let held = false;
let launching = false;
const listeners = new Set<() => void>();

function set(next: boolean) {
    held = next;
    document.documentElement.toggleAttribute('data-held', held);
    listeners.forEach((l) => l());
}

export const holdEntrance = () => set(true);

/** Lets the page enter: as part of the intro, or as it usually does. */
export function releaseEntrance(withIntro: boolean) {
    launching = withIntro;
    set(false);
}

/** The intro is over. */
export function endLaunch() {
    launching = false;
}

/** Whether a page that enters now does so as part of the intro. */
export const isLaunching = () => launching;

function subscribe(listener: () => void) {
    listeners.add(listener);

    return () => void listeners.delete(listener);
}

const isHeld = () => held;

export const useEntranceHeld = () => useSyncExternalStore(subscribe, isHeld);
