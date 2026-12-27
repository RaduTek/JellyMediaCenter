import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { getItem, Item, primaryImage } from './api';
import { Entry, menuFor } from './ContextMenu';
import { gestures, Glide } from './glide';
import { unit } from './input';
import { DIRS, memory } from './nav';
import { sound } from './sound';
import { useTyping } from './typing';
import { facts, useData } from './util';

// ---- layout, in pixels of the original at 1366 x 768 ("u") --------------------

type Shape = 'poster' | 'square' | 'wide' | 'text';
/** Every shape fills the same height; "pop" is how much the selected cover grows, "lean" how far edge rows move inwards. */
const SHAPES: Record<Shape, { rows: number; w: number; h: number; pop: number; lean: number }> = {
  square: { rows: 3, w: 122, h: 122, pop: 1.27, lean: 10 },
  poster: { rows: 2, w: 122, h: 183.9, pop: 1.2, lean: 12 },
  wide: { rows: 3, w: 217, h: 122, pop: 1.2, lean: 8 },
  text: { rows: 7, w: 246, h: 51.2, pop: 1.1, lean: 0 },
};
const GAP = 1.8;
/** Where the first column stands: straight below the selected tab. */
const LEFT = 224;
/** The selection moves freely across this many columns before the wall moves along. */
const FREE = 3;
/** Extra space between the last column and the first, where the gallery starts over. */
const SEAM = 70;
/** A jump to a far column only travels this many of them, the rest is skipped. */
const RUN_UP = 10;

const u = (n: number) => `calc(${n.toFixed(2)} * var(--u))`;
const mod = (a: number, n: number) => ((a % n) + n) % n;

function shapeOf(items: Item[]): Shape {
  const t = items[0]?.Type ?? '';
  if (t === 'Genre' || t === 'MusicGenre') return 'text';
  if (/^(Music|Audio|Photo|Folder|CollectionFolder|Playlist)/.test(t)) return 'square';
  if (/^(Episode|Video)/.test(t)) return 'wide';
  return 'poster';
}

/**
 * Wall of covers that runs in a circle. Items flow down columns. The selection keeps to the first three
 * columns, starting below the selected tab; beyond those the wall moves instead. Columns are numbered on endlessly (column "cols" is the first one again), and
 * only those near the screen are in the DOM, so libraries with thousands of titles stay smooth.
 * A wall short enough to be seen whole stands still and the selection moves across it instead.
 */
export function Gallery(p: { items: Item[]; memoryKey: string; onOpen: (i: Item) => void; autoFocus?: boolean; viewId?: string; library?: Entry[] }) {
  const { items, memoryKey } = p;
  const { rows, w, h, pop, lean } = SHAPES[shapeOf(items)];
  const text = shapeOf(items) === 'text';
  const pitch = w + GAP;
  const cols = Math.ceil(items.length / rows);
  const [room, setRoom] = useState(() => innerWidth / unit() - LEFT);
  const loops = cols * pitch > room;
  const inColumn = (c: number) => Math.min(rows, items.length - mod(c, cols) * rows);

  const box = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [sel, setSel] = useState(() => {
    const i = Math.min(memory.get(memoryKey) ?? 0, items.length - 1);
    return { c: Math.floor(i / rows), r: i % rows };
  });
  /** How many columns the selection stands from the first one in view. */
  const slot = () => Math.max(0, Math.min(FREE - 1, sel.c - Math.round(glide.target)));
  const [glide] = useState(() => new Glide(loops ? sel.c - (memory.get(`${memoryKey}.slot`) ?? 0) : 0, loops ? cols : 1, loops));
  const [base, setBase] = useState(Math.floor(glide.pos));
  const frame = useRef({ id: 0, last: 0 });
  /** The row to return to after passing a shorter column. */
  const row = useRef(sel.r);
  const wantFocus = useRef(p.autoFocus !== false);
  const arriving = useRef(true);

  const x = (c: number) => c * pitch + Math.floor(c / cols) * SEAM;
  const paint = () => {
    const from = Math.floor(glide.pos);
    const at = x(from) + (x(from + 1) - x(from)) * (glide.pos - from);
    track.current!.style.transform = `translate3d(${u(-at)}, 0, 0)`;
    setBase(from);
  };
  const run = () => {
    const f = frame.current;
    if (f.id) return;
    f.last = performance.now();
    const tick = (now: number) => {
      glide.step(Math.min(0.04, Math.max(0, (now - f.last) / 1000)));
      f.last = now;
      live.current.paint();
      f.id = glide.resting || glide.held ? 0 : requestAnimationFrame(tick);
    };
    f.id = requestAnimationFrame(tick);
  };

  /** Select a cover; "wall" is the column to bring to the front, if the wall should move. */
  const pick = (c: number, r: number, wall?: number) => {
    const next = { c, r: Math.min(r, inColumn(c) - 1) };
    memory.set(memoryKey, mod(c, cols) * rows + next.r);
    setSel(next);
    if (!loops) return;
    const front = wall ?? Math.round(glide.target);
    memory.set(`${memoryKey}.slot`, Math.max(0, Math.min(FREE - 1, c - front)));
    if (wall === undefined) return;
    glide.stiffness = 17;
    glide.to(wall);
    run();
  };
  /** The least the wall has to move to have a column among the free ones. */
  const toShow = (c: number) => Math.max(c - FREE + 1, Math.min(c, Math.round(glide.target)));
  /** One or more columns along, either across the wall or together with it. */
  const along = (by: number, together = false) => {
    const from = loops && together ? Math.round(glide.target) + slot() : sel.c;
    const c = loops ? from + by : Math.abs(by) === 1 ? mod(from + by, cols) : Math.max(0, Math.min(cols - 1, from + by));
    if (c === sel.c) return;
    void sound('move');
    wantFocus.current = true;
    pick(c, row.current, together ? Math.round(glide.target) + by : toShow(c));
  };

  /** Straight to an item, the short way round. Its column comes first unless it is already within reach. */
  const jump = (index: number) => {
    const r = index % rows;
    const front = Math.round(glide.target);
    let c = Math.floor(index / rows);
    if (loops) c += Math.round((front - c) / cols) * cols;
    row.current = r;
    wantFocus.current = true;
    if (c !== sel.c || r !== sel.r) void sound('move');
    const wall = c >= front && c < front + FREE ? front : c;
    if (loops && Math.abs(wall - glide.pos) > RUN_UP) glide.jump(wall - Math.sign(wall - glide.pos) * RUN_UP);
    pick(c, r, wall);
  };
  const typed = useTyping(box, items, jump);

  // Listeners and the animation loop outlive a render; they always go through the latest one.
  const live = useRef({ paint, pick, along, run, slot, sel, loops, pitch });
  live.current = { paint, pick, along, run, slot, sel, loops, pitch };

  useLayoutEffect(() => {
    const measure = () => setRoom(innerWidth / unit() - LEFT);
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  // Start, and start over when the wall itself changes (items added, window resized).
  useLayoutEffect(() => {
    const c = Math.min(mod(sel.c, cols), cols - 1);
    glide.loop = loops;
    glide.count = loops ? cols : 1;
    glide.jump(loops ? c - (memory.get(`${memoryKey}.slot`) ?? 0) : 0);
    setSel({ c, r: Math.min(sel.r, inColumn(c) - 1) });
    paint();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.length, cols, loops, pitch]);

  useLayoutEffect(() => {
    // Arriving on the screen selects a cover, but changing tabs keeps the tabs selected.
    if (arriving.current && document.activeElement?.closest('.lib-head')) wantFocus.current = false;
    arriving.current = false;
    if (!wantFocus.current) return;
    const el = box.current!.querySelector<HTMLElement>('[data-current]');
    if (!el) return;
    wantFocus.current = false;
    el.focus({ preventScroll: true });
  }, [sel, base]);

  useEffect(() => {
    let from = 0;
    let kept = 0;
    const f = frame.current;
    const follow = (c: number) => {
      const l = live.current;
      if (!l.loops || c === l.sel.c) return;
      wantFocus.current = true;
      l.pick(c, row.current);
    };
    const stop = gestures(box.current!, {
      begin: () => {
        from = glide.pos;
        kept = live.current.slot();
      },
      move: (_axis, travelled) => {
        glide.drag(from + travelled / (live.current.pitch * unit()));
        live.current.paint();
        const c = Math.round(glide.pos) + kept;
        if (live.current.loops && c !== live.current.sel.c) void sound('move');
        follow(c);
      },
      end: (_axis, velocity) => {
        // A flick carries on for a while instead of stopping at the next column.
        glide.stiffness = 8;
        glide.release(velocity / (live.current.pitch * unit()), 0.35);
        follow(glide.target + kept);
        live.current.run();
      },
      notch: (_axis, dir) => live.current.along(dir, true),
    });
    return () => {
      stop();
      cancelAnimationFrame(f.id);
      f.id = 0;
    };
  }, [glide]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    const page = Math.max(1, Math.floor(room / pitch));
    const dir = DIRS[e.key];
    if (dir === 'left') along(-1);
    else if (dir === 'right') along(1);
    else if (e.key === 'PageDown') along(page, true);
    else if (e.key === 'PageUp') along(-page, true);
    else if (dir) {
      const to = sel.r + (dir === 'up' ? -1 : 1);
      if (to < 0 || to >= inColumn(sel.c)) return; // leaves the gallery, see moveFocus
      void sound('move');
      row.current = to;
      wantFocus.current = true;
      pick(sel.c, to, toShow(sel.c));
    } else return;
    e.preventDefault();
  };
  const onFocus = (c: number, r: number) => {
    row.current = Math.max(r, c === sel.c && r === sel.r ? row.current : 0);
    // Pointing at a cover selects it where it is; only keys move the wall to it.
    if (c !== sel.c || r !== sel.r) pick(c, r, document.documentElement.dataset.input === 'keys' ? toShow(c) : undefined);
  };

  const shown: number[] = [];
  if (loops) for (let c = base - 3; c <= base + Math.ceil(room / pitch) + 1; c++) shown.push(c);
  else for (let c = 0; c < cols; c++) shown.push(c);
  // The selected cover stays in the DOM while it is out of view, otherwise focus would be lost.
  if (!shown.includes(sel.c)) shown.push(sel.c);
  const index = Math.min(items.length - 1, mod(sel.c, cols) * rows + sel.r);

  return (
    <>
      <div className={`gallery ${text ? 'text' : ''}`} ref={box} data-group onKeyDown={onKeyDown}>
        <div className="gallery-track" ref={track}>
          {shown.flatMap((c) =>
            Array.from({ length: Math.max(0, inColumn(c)) }, (_, r) => {
              const item = items[mod(c, cols) * rows + r];
              const image = text ? undefined : primaryImage(item);
              const selected = c === sel.c && r === sel.r;
              return (
                <button
                  key={`${c}.${r}`}
                  className={selected ? 'cover selected' : 'cover'}
                  data-nav
                  data-current={selected || undefined}
                  tabIndex={selected ? 0 : -1}
                  aria-label={item.Name}
                  style={
                    {
                      width: u(w),
                      height: u(h),
                      left: u(x(c)),
                      top: u(r * (h + GAP)),
                      '--pop': pop,
                      '--lean': u(r === 0 ? lean : r === rows - 1 ? -lean : 0),
                    } as React.CSSProperties
                  }
                  onFocus={() => onFocus(c, r)}
                  onClick={() => p.onOpen(item)}
                  onContextMenu={menuFor(item, { viewId: p.viewId, library: p.library })}
                >
                  {image ? <img src={image} alt="" loading="lazy" draggable={false} /> : <em>{item.Name}</em>}
                  {item.UserData?.Played && <i className="watched" aria-label="Watched" />}
                  {!!item.UserData?.PlayedPercentage && <i className="progress" style={{ width: `${item.UserData.PlayedPercentage}%` }} />}
                </button>
              );
            }),
          )}
        </div>
      </div>
      {typed && (
        <p className="gallery-jump" role="status">
          <span>{typed}</span>
        </p>
      )}
      {items[index] && <Info item={items[index]} />}
      <p className="gallery-count">
        <b>{index + 1}</b>
        <i />
        {items.length}
      </p>
    </>
  );
}

/** What is selected, in up to three lines below the gallery. */
function Info({ item }: { item: Item }) {
  // Lists come without the number of tracks; ask for it once the selection rests on an album.
  const [resting, setResting] = useState('');
  useEffect(() => {
    if (item.Type !== 'MusicAlbum') return;
    const t = setTimeout(() => setResting(item.Id), 250);
    return () => clearTimeout(t);
  }, [item]);
  const { data } = useData(`item.${resting}`, () => (resting ? getItem(resting) : Promise.resolve(null)));
  const [second, third] = facts(data?.Id === item.Id ? data : item);
  return (
    <div className="gallery-info">
      <strong>{item.Name}</strong>
      <span>{second}</span>
      <span>{third}</span>
    </div>
  );
}
