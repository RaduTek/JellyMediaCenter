import { useSyncExternalStore } from 'react';

/** What the info button does on the current screen; nothing on most of them. */
let answer: (() => void) | null = null;
const listeners = new Set<() => void>();

export function answerInfo(next: (() => void) | null) {
    answer = next;
    listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
    listeners.add(listener);

    return () => void listeners.delete(listener);
}

const getAnswer = () => answer;

export const useInfo = () => useSyncExternalStore(subscribe, getAnswer);
