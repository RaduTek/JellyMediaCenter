import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Item, primaryImage } from './api';
import { DIRS } from './nav';
import { player } from './player';
import { clock, usePlayer } from './util';

/**
 * Now Playing for music, after AudioNowPlaying.xml. Left alone for a while the commands slide away, the cover
 * grows and then changes sides every now and then. Measures and times are the original's.
 */
type Place = 'menu' | 'right' | 'left';
const REST = 15_000;
const SWITCH = 45_000;
const FACT = 11_000;

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function Cover({ item, resting }: { item: Item; resting: Place | null }) {
  const art = primaryImage(item, 720);
  const box = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(art);
  const { paused } = usePlayer();
  useEffect(() => {
    if (art === shown) return;
    if (!resting || reduced()) return setShown(art);
    // Shrinks towards the text and comes back as the next album.
    box.current!.animate(
      [
        { scale: 1, easing: 'ease-in-out' },
        { scale: 0.25, offset: 0.2, easing: 'ease-in-out' },
        { scale: 0.95, offset: 0.4, easing: 'ease-out' },
        { scale: 1 },
      ].map((k) => ({ ...k, transformOrigin: resting === 'right' ? '0 50%' : '100% 50%' })),
      2500,
    );
    const t = setTimeout(() => setShown(art), 350);
    return () => clearTimeout(t);
  }, [art]);
  return (
    <div className="np-cover">
      <div ref={box}>
        {shown ? <img src={shown} alt="" draggable={false} /> : <Note />}
        <PausedBadge on={paused} />
      </div>
    </div>
  );
}

/** Stands in for a missing cover. */
const Note = () => (
  <svg className="np-note" viewBox="0 0 400 400" aria-hidden>
    <path d="M137 111L275 42V262a37 33 -35 1 1-13-42V97L151 158V320a37 33 -35 1 1-14-42Z" />
  </svg>
);

const PausedBadge = ({ on }: { on: boolean }) => (
  <svg className={on ? 'np-paused on' : 'np-paused'} viewBox="0 0 54 54" aria-hidden>
    <defs>
      <radialGradient id="npBall" cx=".5" cy="1" r=".95">
        <stop offset="0" stopColor="#cfd0d2" />
        <stop offset=".45" stopColor="#77787a" />
        <stop offset="1" stopColor="#4b4a4a" />
      </radialGradient>
      <linearGradient id="npShine" x2="0" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity=".7" />
        <stop offset="1" stopColor="#fff" stopOpacity=".12" />
      </linearGradient>
    </defs>
    <circle cx="27" cy="27" r="24.500" fill="url(#npBall)" stroke="#a9abae" strokeWidth="1.500" />
    <ellipse cx="27" cy="14.500" rx="17" ry="11" fill="url(#npShine)" />
    <path d="M16.500 15.500h7.500v24h-7.500zM30.500 15.500H38v24h-7.500z" fill="#f1f1f1" />
  </svg>
);

/** One line that cycles through what else there is to say; each fact drops in from above. */
function Facts({ item }: { item: Item }) {
  const { queue, index } = usePlayer();
  const [turn, setTurn] = useState(0);
  const after = queue[index + 1];
  const facts = [queue.length > 1 && `${index + 1} of ${queue.length}`, item.ProductionYear, after && `Next: ${after.Name}`].filter(Boolean);
  useEffect(() => {
    const t = setInterval(() => setTurn((n) => n + 1), FACT);
    return () => clearInterval(t);
  }, []);
  const at = (n: number) => facts[n % facts.length];
  const changing = turn > 0 && facts.length > 1;
  return (
    <div className="np-facts">
      {changing && <span key={turn - 1} className="gone">{at(turn - 1)}</span>}
      {facts.length > 0 && <span key={changing ? turn : 0} className={changing ? 'come' : ''}>{at(turn)}</span>}
    </div>
  );
}

export const Check = () => (
  <svg className="check" viewBox="0 0 27 26" aria-hidden>
    <path d="M5 13.500l5.200 5.500L22 7" />
  </svg>
);

export function Music({ item }: { item: Item }) {
  const s = usePlayer();
  const [place, setPlace] = useState<Place>('menu');
  const menu = useRef<HTMLDivElement>(null);
  const chosen = useRef<HTMLElement | null>(null);
  const live = useRef(place);
  live.current = place;
  const rested = useRef(false);
  if (place !== 'menu') rested.current = true;

  useEffect(() => {
    let timer = 0;
    const wake = () => {
      setPlace('menu');
      clearTimeout(timer);
      timer = window.setTimeout(() => setPlace('right'), REST);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const resting = live.current !== 'menu';
      const dir = DIRS[e.key];
      wake();
      // The first key only brings the commands back.
      if (resting && (dir || e.key === 'Enter')) return e.preventDefault();
      if (dir === 'left') player.skip(-10);
      else if (dir === 'right') player.skip(30);
      else if (e.key === ' ') player.toggle();
      else return;
      e.preventDefault();
    };
    // Some browsers press the selected button when Space is let go.
    const onKeyUp = (e: KeyboardEvent) => e.key === ' ' && e.preventDefault();
    // Browsers also report moves when things slide under a still pointer.
    const onMove = (e: PointerEvent) => (e.movementX || e.movementY) && wake();
    wake();
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('keyup', onKeyUp, true);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerdown', wake);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('keyup', onKeyUp, true);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', wake);
    };
  }, []);

  useEffect(() => {
    if (place === 'menu') return;
    const t = setTimeout(() => setPlace(place === 'right' ? 'left' : 'right'), SWITCH);
    return () => clearTimeout(t);
  }, [place]);

  // The commands are inert while away, which takes the focus from them.
  useLayoutEffect(() => {
    if (place === 'menu') (chosen.current ?? menu.current?.querySelector('button'))?.focus({ preventScroll: true });
  }, [place]);

  const command = (label: string, on: boolean, run: () => void) => (
    <button className="btn" data-nav aria-pressed={on} onClick={run} onFocus={(e) => (chosen.current = e.currentTarget)}>
      {label}
      {on && <Check />}
    </button>
  );
  return (
    <div className={`np ${place} ${rested.current ? '' : 'entering'}`}>
      <div className="np-menu-glow" />
      <div className="np-stage">
        <div className="np-glow">
          <i />
        </div>
        {/* A new element for every place: the text is not seen moving, it fades in where it belongs. */}
        <div className="np-text" key={place}>
          <h1>{item.Name}</h1>
          <p>{item.AlbumArtist}</p>
          <p>{item.Album}</p>
          <time>{clock(s.time)}</time>
          {s.error ? <p className="np-error">{s.error}</p> : <Facts item={item} />}
        </div>
        <Cover item={item} resting={place === 'menu' ? null : place} />
        <div className="np-menu" ref={menu} inert={place !== 'menu'}>
          {command('Shuffle', s.shuffle, () => player.toggleShuffle())}
          {command('Repeat', s.repeat, () => player.toggleRepeat())}
        </div>
      </div>
    </div>
  );
}
