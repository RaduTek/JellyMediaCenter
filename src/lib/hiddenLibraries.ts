import { useSyncExternalStore } from 'react';

const KEY = 'jmc.hiddenLibraries';
const listeners = new Set<() => void>();
let hidden: string[] = JSON.parse(localStorage.getItem(KEY) ?? '[]');

/** Leaves a library out of the start menu, in this browser only, or brings it back. */
export function showLibrary(id: string, shown: boolean) {
    const others = hidden.filter((other) => other !== id);
    hidden = shown ? others : [...others, id];
    localStorage.setItem(KEY, JSON.stringify(hidden));
    listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
    listeners.add(listener);

    return () => void listeners.delete(listener);
}

const getHidden = () => hidden;

/** The ids of the libraries that are left out. */
export const useHiddenLibraries = () => useSyncExternalStore(subscribe, getHidden);
