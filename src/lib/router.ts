import { useSyncExternalStore } from 'react';
import { memory } from './memory';

// Hash router: needs no rewrite rules on the web server.

const parse = () =>
    location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);

let route = parse();
let depth = 0;
let returned = false;
const listeners = new Set<() => void>();

window.addEventListener('hashchange', () => {
    route = parse();
    listeners.forEach((l) => l());
});

function subscribe(listener: () => void) {
    listeners.add(listener);

    return () => void listeners.delete(listener);
}

const getRoute = () => route;

export const useRoute = () => useSyncExternalStore(subscribe, getRoute);

// Details open on a card in front of another page. Which one is kept for the tab, so it survives a
// reload.
const BASES = 'jmc.bases';
const bases = new Map<string, string[]>(JSON.parse(sessionStorage.getItem(BASES) ?? '[]'));
const deckKey = (r: string[]) => r.slice(0, 2).join('/');

const DECKS = ['album', 'song', 'item'];

export const isDeck = (r: string[]) => DECKS.includes(r[0]);

/** The page behind a deck; the start menu when it was opened from a bare link. */
const NOWHERE: string[] = [];

export const baseOf = (r: string[]) => bases.get(deckKey(r)) ?? NOWHERE;

export function go(...segments: string[]) {
    const hash = '#/' + segments.map(encodeURIComponent).join('/');

    if (hash === location.hash) {
        return;
    }

    if (isDeck(segments)) {
        bases.set(deckKey(segments), isDeck(route) ? baseOf(route) : route);
        // It opens on its first slide; only "back" returns to a later one.
        memory.delete(`deck.${segments[1]}`);
        sessionStorage.setItem(BASES, JSON.stringify([...bases]));
    }

    returned = false;
    depth++;
    location.hash = hash;
}

/** Swap the current screen without adding a step to "back" (used by pivots). */
export function swap(...segments: string[]) {
    location.replace('#/' + segments.map(encodeURIComponent).join('/'));
}

/** Something in front of the page that "back" closes first. */
let inFront: (() => void) | null = null;

export function interceptBack(close: (() => void) | null) {
    inFront = close;
}

export function back() {
    if (inFront) {
        return inFront();
    }

    returned = true;

    if (depth > 0) {
        depth--;
        history.back();
    } else if (route.length) {
        swap(...(isDeck(route) ? baseOf(route) : []));
    }
}

/** Leaves several pages at once, or opens another one when they were not opened from here. */
export function backBy(steps: number, ...otherwise: string[]) {
    if (depth < steps) {
        swap(...otherwise);

        return;
    }

    returned = true;
    depth -= steps;
    history.go(-steps);
}

/** Be on the start menu at once, with nothing to go back to. */
export function restart() {
    returned = false;
    depth = 0;
    route = [];
    listeners.forEach((l) => l());
    swap();
}

/** Whether the current page was returned to, rather than opened. */
export const cameBack = () => returned;

export function home() {
    if (route.length) {
        go();
    }
}
