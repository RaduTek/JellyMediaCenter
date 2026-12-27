import { useSyncExternalStore } from 'react';
import { Item } from '../api/types';

export interface Selection {
    item: Item;
    /** The library it was found in. */
    viewId?: string;
}

/** The selected cover of the gallery on screen, for the commands outside of it. */
let selection: Selection | null = null;
const listeners = new Set<() => void>();

const set = (next: Selection | null) => {
    selection = next;
    listeners.forEach((l) => l());
};

export const getSelection = () => selection;

/** Returns what takes it back, which does nothing once another gallery has its own. */
export function select(next: Selection) {
    set(next);

    return () => {
        if (selection === next) {
            set(null);
        }
    };
}

function subscribe(listener: () => void) {
    listeners.add(listener);

    return () => void listeners.delete(listener);
}

export const useSelection = () => useSyncExternalStore(subscribe, getSelection);
