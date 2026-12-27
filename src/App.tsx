import { useEffect, useLayoutEffect, useRef } from 'react';
import { ContextMenu, useMenu, watchContextMenu } from './ContextMenu';
import { IconDefs } from './Icons';
import { pointerMoved, showOverlay, watchInput } from './input';
import { Mosaic } from './Mosaic';
import { Overlay } from './Overlay';
import { runShortcut } from './keys';
import { back, baseOf, DIRS, home, isDeck, moveFocus, pageFocus, toggleFullscreen, useRoute } from './nav';
import { player } from './player';
import { Inset, NowPlaying } from './NowPlaying';
import { swoosh } from './press';
import { sound } from './sound';
import { PhotoScreen, SeriesScreen } from './Details';
import { ContinueScreen, FolderScreen, LibraryScreen, SearchScreen } from './Library';
import { Login } from './Login';
import { Settings } from './Settings';
import { Decks } from './SlideDeck';
import { Start } from './Start';
import { usePlayer, useSession } from './util';

function Screen({ route }: { route: string[] }) {
  const [name, a, b, c] = route;
  switch (name) {
    case 'library':
      return <LibraryScreen key={a} id={a} pivot={b} filter={c} />;
    case 'folder':
      return <FolderScreen key={a} id={a} />;
    case 'series':
      return <SeriesScreen key={a} id={a} seasonId={b} />;
    case 'photo':
      return <PhotoScreen key={a} id={a} />;
    case 'search':
      return <SearchScreen key={a} kind={a} />;
    case 'continue':
      return <ContinueScreen key={a} kind={a} />;
    case 'settings':
      return <Settings />;
    case 'playing':
      return <NowPlaying />;
    default:
      return <Start />;
  }
}

/** Keys and pointer behaviour shared by every screen. Screens may preventDefault to take over. */
function useGlobalInput() {
  useEffect(() => {
    const unwatch = watchInput();
    const unwatchMenu = watchContextMenu();
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || runShortcut(e) || e.ctrlKey || e.metaKey || e.altKey) return;
      const typing = e.target instanceof HTMLInputElement;
      const dir = DIRS[e.key];
      if (dir) {
        if (typing && (dir === 'left' || dir === 'right')) return;
        e.preventDefault();
        moveFocus(dir);
        return;
      }
      // In a text field Backspace goes back once it is empty, but not while the key is held to clear it.
      const erasing = e.target instanceof HTMLInputElement && (e.target.value !== '' || e.repeat);
      if (e.key === 'Escape' || e.key === 'BrowserBack' || (e.key === 'Backspace' && !erasing)) {
        e.preventDefault();
        void sound('back');
        back();
        return;
      }
      if (typing) return;
      if ((e.key === 'PageDown' || e.key === 'PageUp') && pageFocus(e.key === 'PageDown' ? 1 : -1)) return e.preventDefault();
      const media: Record<string, () => void> = {
        MediaPlayPause: () => player.toggle(),
        MediaStop: () => void player.stop(),
        MediaTrackNext: () => void player.next(),
        MediaTrackPrevious: () => void player.prev(),
        p: () => player.toggle(),
        m: () => player.toggleMute(),
        f: toggleFullscreen,
        '+': () => player.setVolume(player.state.volume + 0.05),
        '-': () => player.setVolume(player.state.volume - 0.05),
        Home: home,
      };
      const action = media[e.key];
      if (action) {
        e.preventDefault();
        action();
      }
    };
    const onMove = (e: MouseEvent) => {
      if (!pointerMoved(e)) return;
      showOverlay();
      const el = (e.target as Element).closest?.<HTMLElement>('[data-nav]');
      if (el && !('still' in el.dataset) && el !== document.activeElement && !(document.activeElement instanceof HTMLInputElement)) {
        el.focus({ preventScroll: true });
        void sound('move');
      }
    };
    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element).closest?.<HTMLElement>('[data-nav]');
      if (el) void sound('select');
      if (el?.matches('.btn')) swoosh(el);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('click', onClick);
    return () => {
      unwatch();
      unwatchMenu();
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('click', onClick);
    };
  }, []);
}

/** Gives the focus back to what opened the deck once it closes, or to the page's current item if that is gone. */
function useReturnFocus(open: boolean) {
  const opener = useRef<Element | null>(null);
  const was = useRef(false);
  // While rendering, because the page behind loses the focus as soon as it becomes inert.
  if (open && !was.current) opener.current = document.activeElement;
  useLayoutEffect(() => {
    const closing = was.current && !open;
    was.current = open;
    const now = document.activeElement;
    if (!closing || (now && now !== document.body && !now.closest('[inert]'))) return;
    const from = opener.current;
    const find = (what: string) => document.querySelector(`.base ${what}`);
    const to = from?.isConnected && from.matches('.base [data-nav]') ? from : (find('[data-current]') ?? find('[data-nav]'));
    (to as HTMLElement | null)?.focus({ preventScroll: true });
  }, [open]);
}

export function App() {
  const session = useSession();
  const route = useRoute();
  const { item } = usePlayer();
  const menu = useMenu();
  useGlobalInput();
  useReturnFocus(!!session && isDeck(route));

  useEffect(() => {
    if (!session) void player.stop();
  }, [session]);

  if (!session) return <Login />;
  const deck = isDeck(route);
  const receded = !!menu && !menu.closing;
  const page = deck ? baseOf(route) : route;
  const start = page.length === 0;
  const full = route[0] === 'playing';
  const audio = item?.MediaType === 'Audio';
  const video = full && !audio;
  // The start menu has its own Now Playing row, and the player shows the real thing.
  const inset = item && !full && !start;
  return (
    <div className={`app ${inset ? 'has-inset' : ''} ${video ? 'video' : ''} ${menu ? 'with-menu' : ''} ${receded ? 'receded' : ''}`}>
      <IconDefs />
      <div className="backdrop-anim" aria-hidden>
        <i />
        <i />
        <i />
        <b />
        <b />
      </div>
      <Mosaic on={!audio || deck ? null : full ? 'playing' : start ? 'start' : null} />
      <div className={deck ? 'base behind' : 'base'} inert={deck || receded}>
        <Screen route={page} />
        {inset && <Inset />}
      </div>
      <div inert={receded}>
        <Decks route={deck ? route : null} instantly={full} />
      </div>
      <ContextMenu />
      <Overlay />
    </div>
  );
}
