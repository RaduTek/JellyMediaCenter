import { useSyncExternalStore } from 'react';

/** Some browsers only offer it for videos, iPhones for example. */
export const canFullscreen = document.fullscreenEnabled;

export function toggleFullscreen() {
    if (!canFullscreen) {
        return;
    }

    const change = document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen();

    // Refused by the browser: stay as it is.
    change.catch(() => {});
}

function subscribe(listener: () => void) {
    document.addEventListener('fullscreenchange', listener);

    return () => document.removeEventListener('fullscreenchange', listener);
}

const isFullscreen = () => !!document.fullscreenElement;

export const useFullscreen = () => useSyncExternalStore(subscribe, isFullscreen);
