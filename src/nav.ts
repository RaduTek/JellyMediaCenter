import { useSyncExternalStore } from 'react';
import { sound } from './sound';

// ---- hash router: needs no rewrite rules on the web server -----------------

const parse = () => location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
let route = parse();
let depth = 0;
const listeners = new Set<() => void>();
window.addEventListener('hashchange', () => {
  route = parse();
  listeners.forEach((l) => l());
});

export const useRoute = () =>
  useSyncExternalStore(
    (l) => (listeners.add(l), () => void listeners.delete(l)),
    () => route,
  );

// Details open on a card in front of another page. Which one is kept for the tab, so it survives a reload.
const BASES = 'jmc.bases';
const bases = new Map<string, string[]>(JSON.parse(sessionStorage.getItem(BASES) ?? '[]'));
const deckKey = (r: string[]) => r.slice(0, 2).join('/');
export const isDeck = (r: string[]) => r[0] === 'album' || r[0] === 'item';
/** The page behind a deck; the start menu when it was opened from a bare link. */
const NOWHERE: string[] = [];
export const baseOf = (r: string[]) => bases.get(deckKey(r)) ?? NOWHERE;

export function go(...segments: string[]) {
  const hash = '#/' + segments.map(encodeURIComponent).join('/');
  if (hash === location.hash) return;
  if (isDeck(segments)) {
    bases.set(deckKey(segments), isDeck(route) ? baseOf(route) : route);
    memory.delete(`deck.${segments[1]}`); // opens on its first slide; only "back" returns to a later one
    sessionStorage.setItem(BASES, JSON.stringify([...bases]));
  }
  depth++;
  location.hash = hash;
}
/** Swap the current screen without adding a step to "back" (used by pivots). */
export function swap(...segments: string[]) {
  location.replace('#/' + segments.map(encodeURIComponent).join('/'));
}
/** Something in front of the page that "back" closes first. */
let inFront: (() => void) | null = null;
export const interceptBack = (close: (() => void) | null) => void (inFront = close);

export function back() {
  if (inFront) return inFront();
  if (depth > 0) {
    depth--;
    history.back();
  } else if (route.length) swap(...(isDeck(route) ? baseOf(route) : []));
}
export function home() {
  if (route.length) go();
}

export const toggleFullscreen = () =>
  void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});

/** Remembers the focused position of each screen, so "back" returns to it. */
export const memory = new Map<string, number>();

// ---- arrow key navigation --------------------------------------------------

export type Dir = 'left' | 'right' | 'up' | 'down';
export const DIRS: Record<string, Dir> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };

/** Move focus to the nearest [data-nav] element in a direction. */
export function moveFocus(dir: Dir) {
  const root: ParentNode = document.querySelector('[data-modal]') ?? document;
  const all = [...root.querySelectorAll<HTMLElement>('[data-nav]:not(:disabled, [inert] *)')];
  const from = document.activeElement as HTMLElement | null;
  if (!from || !all.includes(from)) {
    (root.querySelector<HTMLElement>('[data-autofocus]') ?? all[0])?.focus({ preventScroll: true });
    return;
  }
  const a = from.getBoundingClientRect();
  const horizontal = dir === 'left' || dir === 'right';
  let best: HTMLElement | null = null;
  let bestScore = Infinity;
  for (const el of all) {
    if (el === from) continue;
    const b = el.getBoundingClientRect();
    if (!b.width || !b.height) continue;
    const ahead = dir === 'left' ? a.left - b.right : dir === 'right' ? b.left - a.right : dir === 'up' ? a.top - b.bottom : b.top - a.bottom;
    if (ahead < -4) continue;
    // Gap between the two boxes across the direction of travel; zero when they overlap.
    const aside = horizontal ? Math.max(0, b.top - a.bottom, a.top - b.bottom) : Math.max(0, b.left - a.right, a.left - b.right);
    const offCentre = horizontal ? Math.abs(a.top + a.height / 2 - b.top - b.height / 2) : Math.abs(a.left + a.width / 2 - b.left - b.width / 2);
    const score = ahead + aside * 3 + offCentre * 0.2;
    if (score < bestScore) [best, bestScore] = [el, score];
  }
  // Entering a group of controls from outside lands on its current one.
  const group = best?.closest('[data-group]');
  if (group && !group.contains(from)) best = group.querySelector<HTMLElement>('[data-current]') ?? best;
  if (best) {
    best.focus({ preventScroll: true });
    best.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
    void sound('move');
  }
}

/** Move a page up or down in the list that holds the focus. Tells whether there was one. */
export function pageFocus(by: 1 | -1) {
  const from = document.activeElement as HTMLElement | null;
  const list = from?.parentElement?.closest<HTMLElement>('.list, .deck-scroll');
  if (!from || !list) return false;
  const all = [...list.querySelectorAll<HTMLElement>('[data-nav]')];
  const at = all.indexOf(from);
  const page = Math.max(1, Math.floor(list.clientHeight / from.offsetHeight) - 1);
  const to = all[Math.max(0, Math.min(all.length - 1, at + by * page))];
  if (to === from) return true;
  to.focus({ preventScroll: true });
  to.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  void sound('move');
  return true;
}
