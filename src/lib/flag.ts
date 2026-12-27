import { useSyncExternalStore } from 'react';

/** A setting that is on or off, kept in this browser. */
export function createFlag(key: string, initial: boolean) {
    const listeners = new Set<() => void>();
    const kept = localStorage.getItem(key);
    let on = kept ? kept === 'on' : initial;

    return {
        get: () => on,
        set(next: boolean) {
            on = next;
            localStorage.setItem(key, next ? 'on' : 'off');
            listeners.forEach((l) => l());
        },
        subscribe(listener: () => void) {
            listeners.add(listener);

            return () => void listeners.delete(listener);
        },
    };
}

export type Flag = ReturnType<typeof createFlag>;

export const useFlag = (flag: Flag) => useSyncExternalStore(flag.subscribe, flag.get);
