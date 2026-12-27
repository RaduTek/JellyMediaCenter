import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import { getEpisodes, getNextUp, Item, setFavorite, setPlayed } from './api';
import { unit } from './input';
import { go, interceptBack, useRoute } from './nav';
import { player, shuffled } from './player';
import { afterSwoosh } from './press';
import { sound } from './sound';
import { albumTracks, open, playAll, playVideo, resumeSeconds } from './util';

/**
 * The menu behind the right mouse button, the menu key and a long press. The page steps back, the item it was
 * asked for stays in front, and the panel next to it offers things to do with the item and with its library.
 */
export interface Entry {
  label: string;
  run: () => unknown;
}
interface Menu {
  /** What was selected on the page. */
  el: HTMLElement;
  sections: Entry[][];
  at: number;
  closing: boolean;
}

const LEAVE = 200;
let menu: Menu | null = null;
const listeners = new Set<() => void>();
const set = (next: Menu | null) => {
  menu = next;
  listeners.forEach((l) => l());
};
export const useMenu = () =>
  useSyncExternalStore(
    (l) => (listeners.add(l), () => void listeners.delete(l)),
    () => menu,
  );

export function closeMenu() {
  if (!menu || menu.closing) return;
  interceptBack(null);
  set({ ...menu, closing: true });
  setTimeout(() => set(null), LEAVE);
}

function openMenu(el: HTMLElement, sections: Entry[][]) {
  if (menu) return;
  el.focus({ preventScroll: true });
  void sound('select');
  interceptBack(closeMenu);
  set({ el, sections: sections.filter((s) => s.length), at: performance.now(), closing: false });
}

interface Options {
  /** Where the item was found: the library, and what its page offers. */
  viewId?: string;
  library?: Entry[] | null;
  /** What selecting the item does, where that is not the usual thing. */
  open?: () => void;
}
/** Goes on whatever stands for an item: onContextMenu={menuFor(item)}. */
export const menuFor = (item: Item, o: Options = {}) => (e: React.MouseEvent<HTMLElement>) =>
  openMenu(e.currentTarget, [itemEntries(item, o), [...(o.library ?? libraryEntries(item)), ...link('Settings', 'settings')]]);

// ---- what is on it -------------------------------------------------------------

/** A way to another page, unless that is where we are. */
const link = (label: string, ...to: string[]): Entry[] => (location.hash === '#/' + to.join('/') ? [] : [{ label, run: () => go(...to) }]);

function libraryEntries(item: Item): Entry[] {
  if (/^(Audio|Music)/.test(item.Type)) return link('Search', 'search', 'music');
  if (/^(Series|Season|Episode)$/.test(item.Type)) return [...link('Continue watching', 'continue', 'tv'), ...link('Search', 'search', 'tv')];
  if (item.Type === 'Movie') return [...link('Continue watching', 'continue', 'movies'), ...link('Search', 'search', 'movies')];
  return link('Search', 'search', /^Photo/.test(item.Type) ? 'pictures' : 'all');
}

function itemEntries(item: Item, o: Options): Entry[] {
  const { IsFavorite, Played } = item.UserData ?? {};
  const saved = (work: Promise<unknown>) => work.then(() => player.changed());
  const favorite: Entry = {
    label: IsFavorite ? 'Remove from favorites' : 'Add to favorites',
    run: () => saved(setFavorite(item.Id, !IsFavorite)),
  };
  const watched: Entry = { label: Played ? 'Mark as unwatched' : 'Mark as watched', run: () => saved(setPlayed(item.Id, !Played)) };
  const show = (label: string): Entry => ({ label, run: () => open(item, o.viewId) });
  /** Ways to add music to what is playing. */
  const queue = (songs: () => Promise<Item[]>): Entry[] => [
    ...(player.state.item?.MediaType === 'Audio' ? [{ label: 'Play next', run: async () => player.enqueue(await songs(), true) }] : []),
    { label: 'Add to now playing', run: async () => player.enqueue(await songs()) },
  ];

  switch (item.Type) {
    case 'MusicAlbum': {
      const tracks = async () => (await albumTracks(item.Id)).Items;
      return [
        { label: 'Play album', run: async () => player.play(await tracks()) },
        { label: 'Shuffle album', run: async () => player.play(shuffled(await tracks())) },
        ...queue(tracks),
        show('View details'),
        favorite,
      ];
    }
    case 'Audio':
      return [
        { label: 'Play song', run: o.open ?? (() => player.play([item])) },
        ...queue(async () => [item]),
        ...(item.AlbumId ? link('View album', 'album', item.AlbumId) : []),
        favorite,
      ];
    case 'MusicArtist':
      return [{ label: 'Play all', run: () => playAll(o.viewId, 'Audio', { albumArtistIds: item.Id }) }, show('View albums'), favorite];
    case 'MusicGenre':
      return [{ label: 'Play all', run: () => playAll(o.viewId, 'Audio', { genreIds: item.Id }) }, show('View albums')];
    case 'Series':
      return [
        {
          label: 'Play next episode',
          run: async () => {
            const next = (await getNextUp(item.Id)).Items[0] ?? (await getEpisodes(item.Id, { limit: 1 })).Items[0];
            if (next) await playVideo(next);
          },
        },
        show('View episodes'),
        watched,
        favorite,
      ];
    case 'Movie':
    case 'Episode':
    case 'Video':
    case 'MusicVideo':
      return [
        ...(resumeSeconds(item) > 0 ? [{ label: 'Resume', run: () => playVideo(item) }] : []),
        { label: resumeSeconds(item) > 0 ? 'Play from beginning' : 'Play', run: () => playVideo(item, true) },
        show('View details'),
        ...(item.SeriesId ? link('View series', 'series', item.SeriesId) : []),
        watched,
        favorite,
      ];
    case 'Photo':
      return [show('View picture'), favorite];
    default:
      return [show('Open')];
  }
}

// ---- how it looks ----------------------------------------------------------------

/** A picture of an element as it is right now, independent of where in the page its styles came from. */
function copyOf(el: HTMLElement) {
  const copy = el.cloneNode(true) as HTMLElement;
  const from = [el, ...el.querySelectorAll<HTMLElement>('*')];
  const to = [copy, ...copy.querySelectorAll<HTMLElement>('*')];
  from.forEach((source, i) => {
    const look = getComputedStyle(source);
    for (const name of look) to[i].style.setProperty(name, look.getPropertyValue(name));
    to[i].style.transition = to[i].style.animation = 'none';
    for (const name of ['data-nav', 'data-current', 'loading', 'id']) to[i].removeAttribute(name);
    if (!(source instanceof HTMLVideoElement)) return;
    // The film goes on playing in the page; a still of it will do here.
    const still = document.createElement('canvas');
    still.width = source.videoWidth;
    still.height = source.videoHeight;
    if (still.width) still.getContext('2d')!.drawImage(source, 0, 0);
    still.style.cssText = 'width: 100%; height: 100%; object-fit: contain';
    to[i].replaceWith(still);
  });
  Object.assign(copy.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', margin: '0', transform: 'none', opacity: '1' });
  return copy;
}

export function ContextMenu() {
  const shown = useMenu();
  const route = useRoute();
  useEffect(() => closeMenu(), [route]);
  return shown && <Panel key={shown.at} shown={shown} />;
}

function Panel({ shown: { el, sections, at, closing } }: { shown: Menu }) {
  const item = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const u = unit();
    const now = el.getBoundingClientRect();
    const [w, h] = [el.offsetWidth, el.offsetHeight];
    const pop = Number(getComputedStyle(el).getPropertyValue('--pop')) || 1;
    // The cover may still be growing; aim for where it ends, and somewhat closer than that.
    const scale = pop * (w > 400 * u ? 1.02 : 1.09);
    const [x, y] = [now.left + now.width / 2, now.top + now.height / 2];
    const front = item.current!;
    front.replaceChildren(copyOf(el));
    front.style.cssText = `left: ${x - w / 2}px; top: ${y - h / 2}px; width: ${w}px; height: ${h}px; --from: ${now.width / w}; --to: ${scale}`;
    el.style.opacity = '0';

    // Beside the item where there is room, otherwise over the far end of it.
    const box = panel.current!;
    const [gap, edge] = [16 * u, 36 * u];
    const right = x + (w * scale) / 2 + gap;
    const left = x - (w * scale) / 2 - gap - box.offsetWidth;
    const far = innerWidth - edge - box.offsetWidth;
    // Level with the middle of the item, but clear of the transport controls at the bottom.
    const top = Math.max(edge, Math.min(y - box.offsetHeight / 2, innerHeight - 62 * u - box.offsetHeight));
    box.style.left = `${right <= far ? right : left >= edge ? left : far}px`;
    box.style.top = `${top}px`;
    box.querySelector('button')?.focus({ preventScroll: true });

    window.addEventListener('resize', closeMenu);
    return () => {
      window.removeEventListener('resize', closeMenu);
      el.style.opacity = '';
    };
  }, []);

  // The page can be used again while the menu is still fading.
  useLayoutEffect(() => {
    if (closing && el.isConnected && !el.closest('[inert]')) el.focus({ preventScroll: true });
  }, [closing]);

  const choose = (entry: Entry) =>
    afterSwoosh(async () => {
      if (!menu || menu.closing) return; // dismissed in the meantime
      closeMenu();
      try {
        await entry.run();
      } catch {
        void sound('error');
      }
    });
  const dismiss = () => {
    void sound('back');
    closeMenu();
  };
  return (
    <div
      className={closing ? 'ctx closing' : 'ctx'}
      inert={closing}
      onClick={(e) => !panel.current!.contains(e.target as Node) && dismiss()}
      // A long press may be reported a second time by the browser itself.
      onContextMenu={() => performance.now() - at > 800 && dismiss()}
    >
      <div className="ctx-item" ref={item} aria-hidden />
      <div className="ctx-panel" ref={panel} data-modal role="menu">
        {sections.map((entries, i) => (
          <div key={i} role="group">
            {entries.map((entry) => (
              <button key={entry.label} className="btn" data-nav role="menuitem" onClick={() => choose(entry)}>
                {entry.label}
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

// ---- how it is asked for -----------------------------------------------------------

/** Asks for the menu of whatever is selected. */
export const askForMenu = () => void document.activeElement?.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));

/** Keeps the browser's own menu away everywhere, and makes a long press count as asking for ours. */
export function watchContextMenu() {
  let press: { id: number; x: number; y: number; timer: number } | null = null;
  let swallow = false;
  const cancel = () => {
    clearTimeout(press?.timer);
    press = null;
  };
  const down = (e: PointerEvent) => {
    cancel();
    swallow = false;
    if (e.pointerType === 'mouse' || !e.isPrimary) return;
    const target = e.target as Element;
    const timer = window.setTimeout(() => {
      press = null;
      const at = { bubbles: true, cancelable: true, clientX: e.clientX, clientY: e.clientY };
      target.dispatchEvent(new MouseEvent('contextmenu', at));
      if (!menu) return;
      // This finger is done: it neither drags the page nor opens the item when it is lifted.
      target.dispatchEvent(new PointerEvent('pointercancel', { ...at, pointerId: e.pointerId }));
      swallow = true;
    }, 550);
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, timer };
  };
  const move = (e: PointerEvent) => press?.id === e.pointerId && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 9 && cancel();
  const up = (e: PointerEvent) => {
    cancel();
    if (e.isTrusted) setTimeout(() => (swallow = false), 100);
  };
  const click = (e: MouseEvent) => {
    if (!swallow) return;
    swallow = false;
    e.preventDefault();
    e.stopPropagation();
  };
  const block = (e: Event) => e.preventDefault();
  // Browsers turn these keys into a contextmenu event at different moments, or not at all. A second one does no harm.
  const key = (e: KeyboardEvent) => {
    if (e.key !== 'ContextMenu' && !(e.key === 'F10' && e.shiftKey)) return;
    e.preventDefault();
    if (!e.repeat) askForMenu();
  };
  window.addEventListener('keydown', key);
  window.addEventListener('contextmenu', block);
  window.addEventListener('pointerdown', down, true);
  window.addEventListener('pointermove', move, true);
  window.addEventListener('pointerup', up, true);
  window.addEventListener('pointercancel', up, true);
  window.addEventListener('click', click, true);
  return () => {
    cancel();
    window.removeEventListener('keydown', key);
    window.removeEventListener('contextmenu', block);
    window.removeEventListener('pointerdown', down, true);
    window.removeEventListener('pointermove', move, true);
    window.removeEventListener('pointerup', up, true);
    window.removeEventListener('pointercancel', up, true);
    window.removeEventListener('click', click, true);
  };
}
