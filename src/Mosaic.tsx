import { useEffect, useMemo, useState } from 'react';
import { flushSync } from 'react-dom';
import { getItems, Item, primaryImage } from './api';
import { unit } from './input';

/**
 * The wall of album covers behind music, after AlbumArtBackground.xml. Covers fall into place one by one,
 * then the whole wall drifts down, and new rows come in at the top. Measures are the original's, in "u".
 */
const TILE = 124;
/** The wall starts this far outside the left edge. */
const BLEED = 100;
/** Milliseconds within which every cover has begun to fall. */
const SPREAD = 3000;
/** Fewer different covers than this do not make a wall. */
const ENOUGH = 6;
const FADE = 500;

/** Deals covers in random order and only repeats one after all others had their turn. */
function dealer(covers: Item[]) {
  let pile: Item[] = [];
  return () => {
    if (!pile.length) pile = covers.map((c) => [Math.random(), c] as const).sort((a, b) => a[0] - b[0]).map(([, c]) => c);
    return pile.pop()!;
  };
}

function Tile({ x, y, deal }: { x: number; y: number; deal: () => Item }) {
  const [delay] = useState(() => Math.round(Math.random() * SPREAD));
  const [src] = useState(() => {
    const pixels = TILE * unit() * devicePixelRatio;
    return primaryImage(deal(), [160, 240, 320].find((h) => h >= pixels) ?? 480);
  });
  const [loaded, setLoaded] = useState(false);
  return (
    <img
      className={loaded ? 'fallen' : ''}
      src={src}
      alt=""
      draggable={false}
      onLoad={() => setLoaded(true)}
      // Whatever falls later lands on top of its neighbours.
      style={{ left: `calc(${x} * var(--u))`, top: `calc(${y} * var(--u))`, zIndex: delay, animationDelay: `${delay}ms` }}
    />
  );
}

const measure = () => ({
  columns: Math.ceil((innerWidth / unit() + BLEED) / TILE),
  // One more than fit, waiting above the screen.
  rows: Math.ceil(innerHeight / unit() / TILE) + 1,
});

function Wall() {
  const [covers, setCovers] = useState<Item[]>([]);
  const [size, setSize] = useState(measure);
  /** Rows that have come in since the start. Also the number of the topmost row; the ones below count down. */
  const [top, setTop] = useState(0);
  const deal = useMemo(() => dealer(covers), [covers]);

  useEffect(() => {
    let live = true;
    // Not through useData: a refresh after every song would replace the whole wall.
    getItems({ recursive: true, includeItemTypes: 'MusicAlbum', imageTypes: 'Primary', sortBy: 'Random', limit: 200 }).then(
      (list) => live && setCovers(list.Items.filter((i) => i.ImageTags?.Primary)),
      () => {}, // the plain background is fine too
    );
    const resize = () => setSize(measure());
    window.addEventListener('resize', resize);
    return () => {
      live = false;
      window.removeEventListener('resize', resize);
    };
  }, []);

  if (covers.length < ENOUGH) return null;
  return (
    <div
      className="mosaic-wall"
      // The drift jumps back by one row here; the rows have to move down in the very same frame.
      onAnimationIteration={(e) => e.target === e.currentTarget && flushSync(() => setTop((n) => n + 1))}
    >
      {/* Flat, because React only recognises a moved tile among its direct siblings. */}
      {Array.from({ length: size.rows }, (_, r) =>
        Array.from({ length: size.columns }, (_, c) => (
          <Tile key={`${top - r}.${c}`} x={c * TILE - BLEED} y={(r - 1) * TILE} deal={deal} />
        )),
      ).flat()}
    </div>
  );
}

/** Stays while going between the player and the start menu, which adds a glow behind its strip. */
export function Mosaic({ on }: { on: 'start' | 'playing' | null }) {
  const [last, setLast] = useState(on);
  useEffect(() => {
    if (on) return setLast(on);
    const t = setTimeout(() => setLast(null), FADE);
    return () => clearTimeout(t);
  }, [on]);
  const shown = on ?? last;
  if (!shown) return null;
  return (
    <div className={`mosaic ${on ? '' : 'leaving'}`} aria-hidden>
      <Wall />
      <i className={shown === 'start' ? 'shown' : ''} />
    </div>
  );
}
