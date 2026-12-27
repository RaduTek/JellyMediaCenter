import { useSyncExternalStore } from 'react';

/**
 * While the intro of the app is on the screen, the page behind it is hidden and waits with the
 * animation it enters with.
 */
let held = false;
/** Whether pages enter as they do at the end of the intro: until told otherwise, or just one. */
let launching: 'no' | 'yes' | 'once' = 'no';
const listeners = new Set<() => void>();

function set(next: boolean) {
    held = next;
    document.documentElement.toggleAttribute('data-held', held);
    listeners.forEach((l) => l());
}

export const holdEntrance = () => set(true);

/** Lets the page enter: as part of the intro, or as it usually does. */
export function releaseEntrance(withIntro: boolean) {
    launching = withIntro ? 'yes' : 'no';
    set(false);
}

/** The intro is over. */
export function endLaunch() {
    launching = 'no';
}

/** Has the next page enter as it does at the end of the intro, however long it takes to load. */
export function launchNext() {
    launching = 'once';
}

/** Asked by a page that enters now: whether it does so as at the end of the intro. */
export function takeLaunch() {
    const launch = launching !== 'no';

    if (launching === 'once') {
        launching = 'no';
    }

    return launch;
}

function subscribe(listener: () => void) {
    listeners.add(listener);

    return () => void listeners.delete(listener);
}

const isHeld = () => held;

export const useEntranceHeld = () => useSyncExternalStore(subscribe, isHeld);
