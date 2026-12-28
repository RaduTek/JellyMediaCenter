import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Item } from '../../api/types';
import { DIRS } from '../../input/focus';
import { gestures, Handlers } from '../../input/gestures';
import { Glide, Range } from '../../input/glide';
import { onModeChange, usingKeys } from '../../input/mode';
import { useTyping } from '../../input/useTyping';
import { Part } from '../../lib/homeLibraries';
import { mod } from '../../lib/math';
import { memory } from '../../lib/memory';
import { still } from '../../lib/motion';
import { select } from '../../lib/selection';
import { screenSize } from '../../lib/screen';
import { sound } from '../../lib/sound';
import { u, unit } from '../../lib/unit';
import { Entry, getMenu, useMenu } from '../context-menu/menu';
import { menuFor } from '../context-menu/menuFor';
import { SelectionFrame } from '../selection-frame/SelectionFrame';
import { FastScroll } from './FastScroll';
import { GalleryCover } from './GalleryCover';
import { Info } from './Info';
import { animateGalleryArrival, Arrival, GalleryArrivalHandle } from './arrival';
import { FastRun, HOLD, STAY } from './fastRun';
import { rush } from './rush';
import { isGrid, Shape, shapeOf, SHAPES } from './shapes';

// Layout is in pixels of the original at 1366 x 768 ("u").

const GAP = 1.8;
/** Where the first column stands: straight below the selected tab. */
const LEFT = 224;
/** Extra space between the last column and the first, where the gallery starts over. */
const SEAM = 70;
/** A wall this close to where it settles has stopped, as far as anyone can see. In columns. */
const STOPPED = 0.03;
/** One this close is slow enough to tap a cover on it. */
const SLOW = 0.15;
/** A jump to a far column only travels this many of them, the rest is skipped. */
const RUN_UP = 10;

/**
 * Wall of covers that runs in a circle. Items flow down columns. The selection keeps to the
 * first three columns, starting below the selected tab; beyond those the wall moves instead.
 * Items without pictures are plain names in wider columns, and there it keeps to the first one,
 * as it does with names beside pictures. Columns are numbered on endlessly
 * (column "cols" is the first one again), and only those near the screen are in the DOM, so
 * libraries with thousands of titles stay smooth. A wall short enough to be seen whole stands
 * still and the selection moves across it instead. Only pointing at a cover can select one
 * outside those columns; the wall catches up once the pointer is no longer in use. A cover cut
 * off by the edge of the screen brings the wall along by one column. Holding left or right for
 * long enough starts a fast run, see fastRun.ts.
 *
 * In a grid of pictures the selection frame lies above the wall, which moves along below it. The
 * selected cover rises into the frame, and drops back when the frame goes on to another one.
 */
export function Gallery(p: {
    items: Item[];
    memoryKey: string;
    onOpen: (i: Item) => void;
    autoFocus?: boolean;
    viewId?: string;
    /** Entries of the menu that change how the items are shown. */
    views?: Entry[];
    /** The page has commands of its own, which the menu does not repeat. */
    hasCommands?: boolean;
    /** Which part of a home library is shown. */
    part?: Part;
    /** Where it is not the usual one for these items. */
    shape?: Shape;
    /** The item to begin with, until another one has been selected. */
    start?: number;
    /** How this gallery is arriving on screen, when not sliding in from another tab. */
    arrival?: Arrival;
}) {
    const { items, memoryKey } = p;
    const shape = p.shape ?? shapeOf(items);
    const { rows, w, h, pop, lean, free, hang = 0 } = SHAPES[shape];
    const grid = isGrid(shape);
    const pitch = w + GAP;
    const cols = Math.ceil(items.length / rows);
    const [room, setRoom] = useState(() => screenSize.width / unit() - LEFT);
    const loops = cols * pitch > room;
    const inColumn = (c: number) => Math.min(rows, items.length - mod(c, cols) * rows);

    const box = useRef<HTMLDivElement>(null);
    const track = useRef<HTMLDivElement>(null);
    /** What the selection frame of a grid is in. */
    const selector = useRef<HTMLDivElement>(null);
    const infoRef = useRef<HTMLDivElement>(null);
    const countRef = useRef<HTMLParagraphElement>(null);
    const arrivalAnim = useRef<GalleryArrivalHandle | null>(null);

    const [sel, setSel] = useState(() => {
        const i = Math.min(memory.get(memoryKey) ?? p.start ?? 0, items.length - 1);

        return { c: Math.floor(i / rows), r: i % rows };
    });

    /**
     * While a gesture moves the wall the selection stays behind. This is how many columns from the
     * first one in view it will stand once the wall has stopped.
     */
    const pending = useRef<number | null>(null);

    /** How many columns the selection stands from the first one in view. */
    const slot = () => {
        const now = Math.max(0, Math.min(free - 1, sel.c - Math.round(glide.target)));

        return pending.current ?? now;
    };

    const [glide] = useState(() => {
        if (!loops) {
            return new Glide(0, 1, false);
        }

        const kept = memory.get(`${memoryKey}.slot`) ?? 0;

        return new Glide(sel.c - kept, cols, true);
    });

    const [base, setBase] = useState(Math.floor(glide.pos));
    const frame = useRef({ id: 0, last: 0 });
    /** The row to return to after passing a shorter column. */
    const row = useRef(sel.r);
    const wantFocus = useRef(p.autoFocus !== false);
    const arriving = useRef(true);
    /** The press under way began on the selected cover, so it opens that one. */
    const opens = useRef(true);
    /** A menu is being opened, which needs its cover to stay where it is. */
    const asking = useRef(false);

    /** Since when left or right is down. */
    const hold = useRef({ key: '', since: 0 });
    const fast = useRef<FastRun | null>(null);
    /** What the fast run shows; "index" is the item in front. */
    const [shownRun, setRun] = useState<{ run: FastRun; index: number } | null>(null);

    /** The covers of the fast run under way. */
    const rushing = useRef<{ run: FastRun; covers: React.ReactNode } | null>(null);

    const x = (c: number) => c * pitch + Math.floor(c / cols) * SEAM;

    /** Where the wall is, in pixels of the original. */
    const wallAt = () => {
        const from = Math.floor(glide.pos);

        return x(from) + (x(from + 1) - x(from)) * (glide.pos - from);
    };

    const paint = () => {
        const wall = u(-wallAt());
        track.current!.style.transform = `translate3d(${wall}, 0, 0)`;

        // A wall that stands still only gives a little when it is pulled, and the frame with it.
        if (selector.current) {
            selector.current.style.translate = loops ? '' : wall;
        }

        setBase(Math.floor(glide.pos));
    };

    const run = () => {
        const f = frame.current;

        if (f.id) {
            return;
        }

        f.last = performance.now();

        const tick = (now: number) => {
            // A fast run needs no frames from here, see rush.ts.
            if (fast.current) {
                f.id = 0;

                return;
            }

            const dt = Math.min(0.04, Math.max(0, (now - f.last) / 1000));
            f.last = now;
            glide.step(dt);
            live.current.paint();

            if (!glide.held && Math.abs(glide.pos - glide.target) < STOPPED) {
                live.current.land();
            }

            if (Math.abs(glide.pos - glide.target) < 0.1) {
                delete box.current?.dataset.moving;

                if (!glide.held && pending.current === null) {
                    endGliding();
                }
            }

            const done = glide.resting || glide.held;
            f.id = done ? 0 : requestAnimationFrame(tick);
        };

        f.id = requestAnimationFrame(tick);
    };

    const endEntering = () => {
        delete box.current?.dataset.entering;
    };

    /** While the wall glides along below the frame, no cover rises into it. */
    const startGliding = () => {
        box.current!.dataset.gliding = '';
    };

    const endGliding = () => {
        delete box.current?.dataset.gliding;
    };

    /** Select a cover; "wall" is the column to bring to the front, if the wall should move. */
    const pick = (c: number, r: number, wall?: number) => {
        const next = { c, r: Math.min(r, inColumn(c) - 1) };

        // Merely settling on the same cover does not cut the entrance short.
        if (next.c !== sel.c || next.r !== sel.r) {
            endEntering();
        }

        endGliding();
        pending.current = null;
        memory.set(memoryKey, mod(c, cols) * rows + next.r);
        setSel(next);

        if (!loops) {
            return;
        }

        const front = wall ?? Math.round(glide.target);
        memory.set(`${memoryKey}.slot`, Math.max(0, Math.min(free - 1, c - front)));

        if (wall === undefined) {
            return;
        }

        glide.stiffness = 17;
        glide.to(wall);
        run();
    };

    /** The wall has stopped, or has to: what stands in the place of the selection becomes it. */
    const land = () => {
        if (pending.current === null) {
            return;
        }

        const front = Math.round(glide.pos);
        const c = front + pending.current;
        pending.current = null;

        if (c !== sel.c) {
            void sound('move');
            wantFocus.current = true;
        }

        pick(c, row.current, front);
    };

    /** The least the wall has to move to have a column among the free ones. */
    const toShow = (c: number) => Math.max(c - free + 1, Math.min(c, Math.round(glide.target)));

    /** One column along if a column is cut off by an edge of the screen, else where the wall is. */
    const toReveal = (c: number) => {
        const front = Math.round(glide.target);
        const grown = (w * (pop - 1)) / 2;
        const left = x(c) - x(front) - hang - grown;
        const right = left + w + 2 * grown;

        if (left < -LEFT) {
            return front - 1;
        }

        return right > room ? front + 1 : front;
    };

    /** Select a cover and move the wall as far as the input in use asks for. */
    const settle = (c: number, r: number) => {
        const wall = usingKeys() ? toShow(c) : toReveal(c);

        if (!loops || wall === Math.round(glide.target)) {
            pick(c, r);

            return;
        }

        if (!usingKeys()) {
            box.current!.dataset.moving = '';
        }

        pick(c, r, wall);
    };

    /** Bring the selection back to where the input in use wants it. */
    const fit = () => {
        if (pending.current !== null) {
            land();

            return;
        }

        // The item of an open menu is shown in front of the wall, in the place it came from.
        if (loops && !fast.current && !getMenu()) {
            settle(sel.c, sel.r);
        }
    };

    /** One or more columns along, either across the wall or together with it. */
    const along = (by: number, together = false) => {
        const from = loops && together ? Math.round(glide.target) + slot() : sel.c;

        let c = from + by;

        // A wall that stands still goes round one column at a time, but stops at its ends on
        // longer jumps.
        if (!loops) {
            c = Math.abs(by) === 1 ? mod(c, cols) : Math.max(0, Math.min(cols - 1, c));
        }

        if (c === sel.c) {
            return;
        }

        void sound('move');
        wantFocus.current = true;
        pick(c, row.current, together ? Math.round(glide.target) + by : toShow(c));
    };

    /**
     * Straight to an item, the short way round. Its column comes first unless it is already within
     * reach.
     */
    const jump = (index: number) => {
        endFast();
        const r = index % rows;
        const front = Math.round(glide.target);
        let c = Math.floor(index / rows);

        if (loops) {
            c += Math.round((front - c) / cols) * cols;
        }

        row.current = r;
        wantFocus.current = true;

        if (c !== sel.c || r !== sel.r) {
            void sound('move');
        }

        const wall = c >= front && c < front + free ? front : c;

        if (loops && Math.abs(wall - glide.pos) > RUN_UP) {
            glide.jump(wall - Math.sign(wall - glide.pos) * RUN_UP);
        }

        pick(c, r, wall);
    };

    /**
     * How far one gesture can take the wall, whose selection stands this many columns from the
     * front. So that a fling from the middle does not spin round and round, it stops with the first
     * or the last column selected. One that is on the screen already is passed, up to the same
     * place a round further.
     */
    const rangeFrom = (pos: number, kept: number): Range => {
        const front = Math.round(pos);
        const selected = front + kept;
        const first = selected - mod(selected, cols);
        const last = first + cols - 1;

        const onScreen = (c: number) => {
            const left = x(c) - x(front);

            return left + w > -LEFT && left < room;
        };

        return {
            low: (onScreen(first) ? first - cols : first) - kept,
            high: (onScreen(last) ? last + cols : last) - kept,
        };
    };

    const startFast = (dir: 1 | -1) => {
        const from = mod(sel.c, cols) * rows + sel.r;

        const fastRun = new FastRun(items, from, dir, {
            front: Math.round(glide.target),
            at: wallAt(),
            left: LEFT,
            room,
            pitch,
            count: cols,
            x,
        });

        fast.current = fastRun;
        // Nothing is selected by a mouse that lies on the wall.
        box.current!.dataset.moving = '';
        void sound('move');
        setRun({ run: fastRun, index: fastRun.index });
    };

    /** The item in front becomes the selected one, and the wall slows down until it is there. */
    const endFast = () => {
        const fastRun = fast.current;

        if (!fastRun) {
            return;
        }

        fast.current = null;
        setRun(null);

        const { index, dir } = fastRun;
        const r = index % rows;
        const first = Math.floor(index / rows);
        const c = first + Math.round((glide.pos - first) / cols) * cols;
        const wall = dir > 0 ? c - free + 1 : c;

        row.current = r;
        wantFocus.current = true;
        pick(c, r, wall);

        if (still()) {
            glide.jump(wall);
        } else {
            // At this pace nobody sees that the wall skips to the last stretch before the item.
            startGliding();
            glide.brake(wall, (-dir * FastRun.BRAKING) / pitch, FastRun.PACE / pitch);
        }

        // The animation that moved the wall is gone by the next frame.
        paint();
    };

    /** Left or right is down. Tells whether a fast run takes care of it. */
    const holding = (e: React.KeyboardEvent, dir: 1 | -1) => {
        const now = performance.now();

        if (!e.repeat || hold.current.key !== e.key) {
            hold.current = { key: e.key, since: now };
        }

        if (loops && !fast.current && now - hold.current.since >= HOLD) {
            startFast(dir);
        }

        return !!fast.current;
    };

    const typed = useTyping(box, items, jump);

    // Listeners and the animation loop outlive a render; they always go through the latest one.
    const latest = {
        paint,
        along,
        fit,
        run,
        endFast,
        land,
        rangeFrom,
        slot,
        startGliding,
        loops,
        pitch,
    };

    const live = useRef(latest);
    live.current = latest;

    const menu = useMenu();

    useEffect(() => {
        const onKeyUp = (e: KeyboardEvent) => {
            if (e.key === hold.current.key) {
                hold.current.key = '';
                live.current.endFast();
            }
        };

        // A key let go while another window is in use is never reported.
        const onBlur = () => {
            hold.current.key = '';
            live.current.endFast();
        };

        window.addEventListener('keyup', onKeyUp, true);
        window.addEventListener('blur', onBlur);

        return () => {
            window.removeEventListener('keyup', onKeyUp, true);
            window.removeEventListener('blur', onBlur);
        };
    }, []);

    const fastRun = shownRun?.run;

    useLayoutEffect(() => {
        if (!fastRun) {
            return;
        }

        const animations = still() ? [] : rush(track.current!, fastRun);

        const timer = setInterval(() => {
            fastRun.advance();
            void sound('move');
            setRun({ run: fastRun, index: fastRun.index });
        }, STAY);

        return () => {
            clearInterval(timer);
            animations.forEach((a) => a.cancel());
        };
    }, [fastRun]);

    useEffect(() => onModeChange(() => live.current.fit()), []);

    useEffect(() => {
        if (!menu) {
            live.current.fit();
        }
    }, [menu]);

    useLayoutEffect(() => {
        const measure = () => setRoom(screenSize.width / unit() - LEFT);
        window.addEventListener('resize', measure);

        return () => window.removeEventListener('resize', measure);
    }, []);

    // Start, and start over when the wall itself changes (items added, window resized).
    useLayoutEffect(() => {
        const c = Math.min(mod(sel.c, cols), cols - 1);
        pending.current = null;
        endGliding();
        glide.loop = loops;
        glide.count = loops ? cols : 1;
        glide.jump(loops ? c - (memory.get(`${memoryKey}.slot`) ?? 0) : 0);
        setSel({ c, r: Math.min(sel.r, inColumn(c) - 1) });
        paint();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [items.length, cols, loops, pitch]);

    // Entrance cascade or randomized return fall, only on initial arrival.
    useLayoutEffect(() => {
        if (!p.arrival || still()) {
            return;
        }

        if (p.arrival === 'enter') {
            box.current!.dataset.entering = '';
        }

        const handle = animateGalleryArrival({
            mode: p.arrival,
            track: track.current!,
            base,
            sel,
            rows,
            shape,
            count: countRef.current,
            info: infoRef.current,
            selector: selector.current?.querySelector<HTMLElement>('.selection-frame'),
            onSettled: endEntering,
        });

        arrivalAnim.current = handle;

        return () => {
            handle.cancel();
            arrivalAnim.current = null;
            endEntering();
        };
        // Only on arrival.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useLayoutEffect(() => {
        // Arriving on the screen selects a cover, but changing tabs keeps the tabs selected.
        if (arriving.current && document.activeElement?.closest('.lib-head')) {
            wantFocus.current = false;
        }

        arriving.current = false;

        if (!wantFocus.current) {
            return;
        }

        const el = box.current!.querySelector<HTMLElement>('[data-current]');

        if (!el) {
            return;
        }

        wantFocus.current = false;
        el.focus({ preventScroll: true });
    }, [sel, base]);

    useEffect(() => {
        let from = 0;
        let kept = 0;
        let range: Range | undefined;
        const f = frame.current;

        /** Takes hold of the wall, also while it is still moving. */
        const begin = () => {
            endEntering();
            arrivalAnim.current?.finish();
            arrivalAnim.current = null;
            live.current.endFast();
            from = glide.pos;
            kept = live.current.slot();
            range = live.current.loops ? live.current.rangeFrom(from, kept) : undefined;
            pending.current = live.current.loops ? kept : null;
            glide.drag(from, range);

            if (live.current.loops) {
                live.current.startGliding();
            }
        };

        const handlers: Handlers = {
            begin,
            brake: () => {
                const gliding = pending.current !== null;

                if (!gliding || Math.abs(glide.pos - glide.target) < SLOW) {
                    return false;
                }

                begin();

                return true;
            },
            move: (_axis, travelled) => {
                glide.drag(from + travelled / (live.current.pitch * unit()), range);
                live.current.paint();
            },
            end: (_axis, velocity) => {
                pending.current = live.current.loops ? kept : null;
                // A flick carries on for a while instead of stopping at the next column.
                glide.stiffness = velocity ? 8 : 17;
                const speed = velocity / (live.current.pitch * unit());

                if (range) {
                    glide.releaseWithin(range, speed, 0.35);
                } else {
                    glide.release(speed, 0.35);
                }

                live.current.run();
            },
            notch: (_axis, dir) => live.current.along(dir, true),
        };

        const stop = gestures(box.current!, handlers, {
            sideways: true,
            touchpadFlicks: true,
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
        const sideways = dir === 'left' || dir === 'right';

        // Any other key only ends it.
        if (fast.current && e.key !== hold.current.key) {
            hold.current.key = '';
            endFast();
            e.preventDefault();

            return;
        }

        // A key stops at what is passing by.
        if (pending.current !== null) {
            land();
            e.preventDefault();

            return;
        }

        if (sideways && holding(e, dir === 'left' ? -1 : 1)) {
            e.preventDefault();

            return;
        }

        if (dir === 'left') {
            along(-1);
        } else if (dir === 'right') {
            along(1);
        } else if (e.key === 'PageDown') {
            along(page, true);
        } else if (e.key === 'PageUp') {
            along(-page, true);
        } else if (dir) {
            const to = sel.r + (dir === 'up' ? -1 : 1);

            // Leaves the gallery, see moveFocus.
            if (to < 0 || to >= inColumn(sel.c)) {
                return;
            }

            void sound('move');
            row.current = to;
            wantFocus.current = true;
            pick(sel.c, to, toShow(sel.c));
        } else {
            return;
        }

        e.preventDefault();
    };

    const onFocus = (c: number, r: number) => {
        const selected = c === sel.c && r === sel.r;
        row.current = Math.max(r, selected ? row.current : 0);

        if (selected) {
            return;
        }

        if (asking.current) {
            pick(c, r);
        } else {
            settle(c, r);
        }
    };

    const onPointerDown = (e: React.PointerEvent) => {
        endFast();
        const active = document.activeElement;
        const cover = (e.target as Element).closest('.cover');
        // Pointing does not take the focus from a text box, so there a click has to do.
        const typing = e.pointerType !== 'touch' && active instanceof HTMLInputElement;
        opens.current = cover === active || typing;
        asking.current = e.button === 2;
    };

    const onClick = (e: React.MouseEvent<HTMLElement>, item: Item) => {
        // Keys press the selected cover, without a pointer.
        if (opens.current || e.detail === 0) {
            p.onOpen(item);

            return;
        }

        e.preventDefault();
        void sound('move');
        // Not every browser does this by itself.
        e.currentTarget.focus({ preventScroll: true });
    };

    const onContextMenu = (e: React.MouseEvent<HTMLElement>, item: Item) => {
        const open = menuFor(item, {
            viewId: p.viewId,
            part: p.part,
            views: p.views,
            hasCommands: p.hasCommands,
        });

        asking.current = true;
        open(e);
        asking.current = false;
    };

    const shown: number[] = [];

    if (fastRun) {
        shown.push(...fastRun.places);
    } else if (loops) {
        for (let c = base - 3; c <= base + Math.ceil(room / pitch) + 1; c++) {
            shown.push(c);
        }
    } else {
        for (let c = 0; c < cols; c++) {
            shown.push(c);
        }
    }

    // The selected cover stays in the DOM while it is out of view, otherwise focus would be lost.
    if (!shown.includes(sel.c)) {
        shown.push(sel.c);
    }

    const selected = Math.min(items.length - 1, mod(sel.c, cols) * rows + sel.r);
    const chosen = items[selected];

    useEffect(() => select({ item: chosen, viewId: p.viewId }), [chosen, p.viewId]);

    const index = shownRun ? shownRun.index : selected;

    /** Which column of the library stands at a place on the wall. */
    const columnAt = (c: number) => mod(fastRun ? fastRun.column(c) : c, cols);

    /** Covers in the outer rows grow towards the middle. */
    const leanOf = (r: number) => {
        if (r === 0) {
            return lean;
        }

        return r === rows - 1 ? -lean : 0;
    };

    const cover = (c: number, r: number) => {
        const item = items[columnAt(c) * rows + r];

        const style = {
            width: u(w),
            height: u(h),
            left: u((fastRun ? fastRun.placeX(c) : x(c)) - hang),
            top: u(r * (h + GAP)),
            '--pop': pop,
            '--lean': u(leanOf(r)),
        };

        return (
            <GalleryCover
                key={`${c}.${r}`}
                item={item}
                shape={shape}
                part={p.part}
                col={c}
                row={r}
                eager={!!fastRun}
                selected={!fastRun && c === sel.c && r === sel.r}
                style={style}
                onFocus={() => onFocus(c, r)}
                onClick={(e) => onClick(e, item)}
                onContextMenu={(e) => onContextMenu(e, item)}
            />
        );
    };

    const covers = () =>
        shown.flatMap((c) => {
            const count = Math.max(0, inColumn(columnAt(c)));

            return Array.from({ length: count }, (_, r) => cover(c, r));
        });

    // They stay the same during a fast run, so there is no need to go through them for every item
    // that comes to the front.
    if (!fastRun) {
        rushing.current = null;
    } else if (rushing.current?.run !== fastRun) {
        rushing.current = { run: fastRun, covers: covers() };
    }

    /** Where the frame goes: to the place the selected cover has once the wall has settled. */
    const selectorStyle = () => {
        const front = loops ? Math.round(glide.target) : 0;
        const c = pending.current === null ? sel.c : front + pending.current;
        const left = x(c) - x(front) - hang;
        const top = sel.r * (h + GAP);

        return {
            width: u(w),
            height: u(h),
            transform: `translate3d(${u(left)}, ${u(top)}, 0)`,
            '--pop': pop,
            '--lean': u(leanOf(sel.r)),
        };
    };

    const classes = ['gallery', grid && 'grid', fastRun && 'fast'];

    return (
        <>
            <div
                className={classes.filter(Boolean).join(' ')}
                ref={box}
                data-group
                data-arrival={p.arrival}
                onKeyDown={onKeyDown}
                onPointerDownCapture={onPointerDown}
            >
                <div className="gallery-track" ref={track}>
                    {rushing.current?.covers ?? covers()}
                </div>
                {grid && (
                    <div className="gallery-selector" ref={selector} style={selectorStyle()}>
                        <SelectionFrame />
                    </div>
                )}
            </div>
            {typed && (
                <p className="gallery-jump" role="status">
                    <span>{typed}</span>
                </p>
            )}
            <FastScroll items={items} shown={shownRun} shape={shape} />
            {!fastRun && items[index] && <Info ref={infoRef} item={items[index]} shape={shape} />}
            <p className="gallery-count" ref={countRef}>
                <b>{index + 1}</b>
                <i />
                {items.length}
            </p>
        </>
    );
}
