import { useSyncExternalStore } from 'react';
import { interceptBack } from './router';

/**
 * A question that has to be answered before anything else: it stands in the bottom right corner,
 * while the whole page steps back. Going back is the same as answering with nothing to do.
 */
export interface Choice {
    label: string;
    run?: () => unknown;
}

/** Something to tick, above the choices. It counts at once, whatever is chosen. */
export interface Option {
    label: string;
    onChange: (on: boolean) => void;
}

export interface Question {
    title: string;
    /** May hold line breaks. */
    message: string;
    option?: Option;
    choices: Choice[];
    /** The choice that is selected when it opens. */
    first: number;
}

export interface OpenDialog extends Question {
    /** What was selected on the page. */
    opener: Element | null;
    closing: boolean;
}

/** As long as "Menu.Hide" takes. */
const LEAVE = 250;

let dialog: OpenDialog | null = null;
let leaving = 0;
const listeners = new Set<() => void>();

const set = (next: OpenDialog | null) => {
    dialog = next;
    listeners.forEach((l) => l());
};

function subscribe(listener: () => void) {
    listeners.add(listener);

    return () => void listeners.delete(listener);
}

const getDialog = () => dialog;

export const useDialog = () => useSyncExternalStore(subscribe, getDialog);

/** Whether a question is waiting for its answer. */
export const isAsking = () => !!dialog && !dialog.closing;

export function closeDialog() {
    if (!dialog || dialog.closing) {
        return;
    }

    interceptBack(null);
    set({ ...dialog, closing: true });
    leaving = window.setTimeout(() => set(null), LEAVE);
}

export function ask(question: Question) {
    if (isAsking()) {
        return;
    }

    // The one before may still be fading.
    clearTimeout(leaving);
    interceptBack(closeDialog);
    set({ ...question, opener: document.activeElement, closing: false });
}
