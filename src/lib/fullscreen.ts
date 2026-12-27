import { useSyncExternalStore } from 'react';
import { createFlag } from './flag';
import { onPhone } from './phone';

/** Some browsers only offer it for videos, iPhones for example. */
export const canFullscreen = document.fullscreenEnabled;

/**
 * Whether the button in the corner goes away while full screen is on. Phones, which are asked for
 * full screen when the app opens, have a gesture of their own to leave it.
 */
export const hideFullscreenButton = createFlag('jmc.hideFullscreenButton', onPhone);

/** Resolves once the browser has done it, or has refused. */
export async function enterFullscreen() {
    try {
        await document.documentElement.requestFullscreen();
    } catch {
        // Refused by the browser: stay as it is.
    }
}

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
