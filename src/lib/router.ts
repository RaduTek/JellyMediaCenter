import { useSyncExternalStore } from 'react';
import { memory } from './memory';

// Hash router: needs no rewrite rules on the web server.

const parse = () =>
    location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);

let route = parse();
let returned = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

/**
 * How many pages of the app lie before this one. Every entry of the history keeps its own number,
 * so that it stays right after a reload, and when the buttons of the browser are used.
 */
const keptDepth = (): number | undefined => history.state?.depth;
let depth = keptDepth() ?? 0;
const keepDepth = () => history.replaceState({ depth }, '');
keepDepth();

window.addEventListener('hashchange', () => {
    const kept = keptDepth();
    route = parse();

    // An address that was typed has none yet.
    if (kept === undefined) {
        returned = false;
        keepDepth();
    } else {
        if (kept !== depth) {
            returned = kept < depth;
        }

        depth = kept;
    }

    notify();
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

const DECKS = ['album', 'playlist', 'song', 'item'];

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
    keepDepth();
}

/** Swap the current screen without adding a step to "back" (used by pivots). */
export function swap(...segments: string[]) {
    location.replace('#/' + segments.map(encodeURIComponent).join('/'));
    keepDepth();
}

/** Something in front of the page that "back" closes first. */
let inFront: (() => void) | null = null;

export function interceptBack(close: (() => void) | null) {
    inFront = close;
    notify();
}

const canGoBack = () => !!inFront || depth > 0 || route.length > 0;

/** Whether "back" leads anywhere. */
export const useCanGoBack = () => useSyncExternalStore(subscribe, canGoBack);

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

/**
 * Be on the start menu at once, with nothing to go back to: it takes the place of the first page
 * the app was opened with.
 */
export function restart() {
    const steps = depth;
    returned = false;
    depth = 0;
    route = [];
    notify();

    if (steps) {
        window.addEventListener('popstate', () => swap(), { once: true });
        history.go(-steps);
    } else {
        swap();
    }
}

/** Whether the current page was returned to, rather than opened. */
export const cameBack = () => returned;

export function home() {
    if (route.length) {
        go();
    }
}
