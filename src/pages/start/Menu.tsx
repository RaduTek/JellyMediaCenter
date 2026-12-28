import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Clock } from '../../components/clock/Clock';
import { FocusLoop } from '../../components/focus-loop/FocusLoop';
import { Orb, START, TileGlass } from '../../icons';
import { DIRS } from '../../input/focus';
import { gestures } from '../../input/gestures';
import { Glide } from '../../input/glide';
import { takeLaunch, useEntranceHeld } from '../../lib/entrance';
import { lerp } from '../../lib/math';
import { still } from '../../lib/motion';
import { screenSize } from '../../lib/screen';
import { sound } from '../../lib/sound';
import { unit } from '../../lib/unit';
import { actionX, rowY } from './layout';
import { launch as launchMenu } from './launch';
import { Row } from './rows';

interface RowNodes {
    title: HTMLElement;
    dim: HTMLElement;
    lit: HTMLElement;
    iconsRow: HTMLElement;
    icons: HTMLElement[];
    windowRow: HTMLElement;
    arts: HTMLElement[];
    labelsRow: HTMLElement;
    labels: HTMLElement[];
    lastD: number;
    lastPos: number;
    lastFocus: number;
    lastTitleOpacity: string;
    lastShown: boolean;
    lastInteractive: boolean;
}

const near = (d: number) => Math.max(0, 1 - Math.abs(d));
// Small icons, large artwork and label of a row travel and fade together.
const shift = (d: number) => rowY(d) - rowY(0);
const presence = (d: number) => Math.max(0, near(d) * 2 - 1);

function collectRows(el: HTMLElement): RowNodes[] {
    const titles = el.querySelectorAll<HTMLElement>('.sm-title');
    const iconsRows = el.querySelectorAll<HTMLElement>('.sm-icons > div');
    const windowRows = el.querySelectorAll<HTMLElement>('.sm-window > div');
    const labelsRows = el.querySelectorAll<HTMLElement>('.sm-labels > div');
    const list: RowNodes[] = [];

    for (let i = 0; i < titles.length; i++) {
        const title = titles[i];
        const dim = title.querySelector<HTMLElement>('.sm-dim');
        const lit = title.querySelector<HTMLElement>('.sm-lit');
        const iconsRow = iconsRows[i];
        const windowRow = windowRows[i];
        const labelsRow = labelsRows[i];

        if (!dim || !lit || !iconsRow || !windowRow || !labelsRow) {
            continue;
        }

        list.push({
            title,
            dim,
            lit,
            iconsRow,
            icons: Array.from(iconsRow.children) as HTMLElement[],
            windowRow,
            arts: Array.from(windowRow.children) as HTMLElement[],
            labelsRow,
            labels: Array.from(labelsRow.children) as HTMLElement[],
            lastD: NaN,
            lastPos: NaN,
            lastFocus: NaN,
            lastTitleOpacity: '',
            lastShown: true,
            lastInteractive: false,
        });
    }

    return list;
}

/** Remembered while the app is open, so returning to the menu lands where you left it. */
const place = { row: '', actions: new Map<string, string>() };

export function Menu({ rows, error }: { rows: Row[]; error?: string }) {
    const root = useRef<HTMLElement>(null);
    const frame = useRef<HTMLButtonElement>(null);
    const leaving = useRef(false);
    const launching = useRef<{ row: number; strip: Animation[]; close: () => void }>(null);
    const cached = useRef<RowNodes[]>([]);
    const held = useEntranceHeld();
    const live = useRef(rows);
    live.current = rows;

    const [glide] = useState(() => {
        const ids = rows.map((r) => r.id);

        const home = [place.row, 'movies', 'tv', 'music']
            .map((id) => ids.indexOf(id))
            .find((i) => i >= 0);

        return {
            rows: new Glide(home ?? 0, rows.length),
            actions: new Map<string, Glide>(),
            frame: 0,
            last: 0,
        };
    });

    const across = (r: Row) => {
        let g = glide.actions.get(r.id);

        if (!g) {
            const kept = r.actions.findIndex((a) => a.id === place.actions.get(r.id));
            g = new Glide(kept >= 0 ? kept : (r.first ?? 0), r.actions.length);
            glide.actions.set(r.id, g);
        }

        if (g.count !== r.actions.length) {
            g.count = r.actions.length;
            g.to(g.stop);
        }

        return g;
    };

    /** Write the current positions straight to the DOM; React only deals with structure. */
    const paint = (force = false) => {
        const el = root.current;

        if (!el) {
            return;
        }

        // The strip that is still coming in would not fade with its row.
        if (launching.current && glide.rows.pos !== launching.current.row) {
            launching.current.strip.forEach((a) => a.finish());
            launching.current.close();
            launching.current = null;
        }

        const px = unit();
        const nodes = cached.current;
        const currentRows = live.current;

        for (let i = 0; i < nodes.length; i++) {
            const row = currentRows[i];

            if (!row) {
                continue;
            }

            const node = nodes[i];
            const d = i - glide.rows.pos;
            const pos = across(row).pos;
            const dChanged = force || d !== node.lastD;
            const posChanged = force || pos !== node.lastPos;

            if (!dChanged && !posChanged) {
                continue;
            }

            const shown = presence(d);
            const isShown = shown > 0;

            if (dChanged) {
                const focus = near(d);
                const tx = (lerp(243, 223, focus) * px).toFixed(2);
                const ty = (rowY(d) * px).toFixed(2);
                node.title.style.transform = `translate3d(${tx}px, calc(${ty}px - 50%), 0)`;

                if (focus !== node.lastFocus) {
                    node.dim.style.opacity = String(1 - focus);
                    node.lit.style.opacity = String(focus);
                    node.lastFocus = focus;
                }

                // Titles below the selection pass the frame on their way up; they are not seen
                // through it.
                const passing = d > 0 && d < 1;
                const clear = Math.abs(2 * d - 1) * 2 - 0.8;
                const titleOpacity = passing ? String(Math.max(0, Math.min(1, clear))) : '1';

                if (titleOpacity !== node.lastTitleOpacity) {
                    node.title.style.opacity = titleOpacity;
                    node.lastTitleOpacity = titleOpacity;
                }

                const shownStr = String(shown);
                const interactive = shown > 0.5;
                const iconsY = ((rowY(d) + 112) * px).toFixed(2);
                node.iconsRow.style.opacity = shownStr;
                node.iconsRow.style.transform = `translate3d(0, ${iconsY}px, 0)`;

                if (force || interactive !== node.lastInteractive) {
                    node.iconsRow.style.pointerEvents = interactive ? 'auto' : 'none';
                    node.lastInteractive = interactive;
                }

                // The frame never moves. Sideways, artwork slides through it and is cut off at its
                // edges; up and down it leaves the frame, level with the small icons of its row.
                const dy = (shift(d) * px).toFixed(2);
                const shiftTransform = `translate3d(0, ${dy}px, 0)`;
                node.windowRow.style.opacity = shownStr;
                node.windowRow.style.transform = shiftTransform;
                node.labelsRow.style.opacity = shownStr;
                node.labelsRow.style.transform = shiftTransform;
            }

            if (isShown && (posChanged || !node.lastShown || force)) {
                for (let k = 0; k < node.icons.length; k++) {
                    const x = k - pos;
                    const style = node.icons[k].style;
                    const iconX = ((357 + actionX(x)) * px).toFixed(2);
                    style.transform = `translate3d(${iconX}px, 0, 0)`;
                    // Only one action stays visible to the left of the selection.
                    style.opacity = String(Math.max(0, Math.min(1, 2 + x)));
                }

                for (let k = 0; k < node.arts.length; k++) {
                    const x = k - pos;
                    const style = node.arts[k].style;
                    const inside = Math.abs(x) < 1;
                    style.visibility = inside ? 'visible' : 'hidden';

                    if (inside) {
                        style.transform = `translate3d(${(x * 100).toFixed(2)}%, 0, 0)`;
                    }
                }

                for (let k = 0; k < node.labels.length; k++) {
                    node.labels[k].style.opacity = String(Math.max(0, near(k - pos) * 2.2 - 1.2));
                }
            } else if (!isShown && (node.lastShown || force)) {
                for (let k = 0; k < node.arts.length; k++) {
                    node.arts[k].style.visibility = 'hidden';
                }
            }

            node.lastD = d;
            node.lastPos = pos;
            node.lastShown = isShown;
        }
    };

    const run = () => {
        if (glide.frame) {
            return;
        }

        glide.last = performance.now();

        const tick = (now: number) => {
            const dt = Math.min(0.04, Math.max(0, (now - glide.last) / 1000));
            glide.last = now;
            glide.rows.step(dt);
            let active = !glide.rows.resting && !glide.rows.held;

            for (const g of glide.actions.values()) {
                g.step(dt);

                if (!g.resting && !g.held) {
                    active = true;
                }
            }

            paint();
            glide.frame = active ? requestAnimationFrame(tick) : 0;
        };

        glide.frame = requestAnimationFrame(tick);
    };

    /** Bring DOM focus and memory in line with the selection. */
    const sync = () => {
        const row = live.current[glide.rows.stop];

        if (!row) {
            return;
        }

        const stop = across(row).stop;
        place.row = row.id;
        place.actions.set(row.id, row.actions[stop].id);
        const el = frame.current;

        if (!el) {
            return;
        }

        el.setAttribute('aria-label', row.actions[stop].label);
        el.focus({ preventScroll: true });
    };

    /**
     * Past either end everything in the menu flies off that way and comes back from the opposite
     * side. The frame is not part of it: it never moves, the contents just leave and enter it.
     */
    const wrap = (dir: number) => {
        if (!root.current || leaving.current || glide.rows.count < 2) {
            return;
        }

        leaving.current = true;
        glide.rows.to(glide.rows.stop);
        run();
        void sound('move');

        const layers = '.sm-titles, .sm-icons, .sm-window, .sm-labels';
        const parts = [...root.current.querySelectorAll(layers)];

        // Just far enough to pass the fades at the screen's edges, so no time goes by with nothing
        // in view: the last row ends at 680 and the first begins at 395, the fades are complete at
        // 88 and 748.
        const spare = Math.max(0, (screenSize.height / unit() - 768) / 2);
        const reach = (side: number) => (side < 0 ? 680 - 88 : 748 - 395) + spare;
        // Tall screens have further to go; they take the same time.
        const haste = 945 / (reach(-1) + reach(1));

        const off = (side: number) => ({
            transform: `translateY(${side * reach(side) * unit()}px)`,
        });

        const time = (side: number, pace: number) => (still() ? 0 : reach(side) * pace * haste);
        const here = { transform: 'translateY(0)' };

        const out = parts.map((e) =>
            e.animate([here, off(-dir)], {
                duration: time(-dir, 0.27),
                easing: 'cubic-bezier(.3, .2, .7, .7)',
                fill: 'forwards',
            }),
        );

        out[0].onfinish = () => {
            leaving.current = false;

            if (!root.current) {
                return;
            }

            glide.rows.jump(dir > 0 ? 0 : glide.rows.count - 1);
            paint();
            sync();

            parts.forEach((e) =>
                e.animate([off(dir), here], {
                    duration: time(dir, 0.34),
                    easing: 'cubic-bezier(.3, .35, .65, .9)',
                }),
            );

            out.forEach((a) => a.cancel());
        };
    };

    /**
     * On entering, the contents zoom out into place around the top left corner of the frame: titles
     * stand on it, the strip hangs from it. The frame itself only fades in with the screen.
     * At the end of the intro and after signing in it is the longer animation of launch.ts instead.
     * Animates "scale", which adds to the transforms written by paint() and wrap().
     */
    useLayoutEffect(() => {
        if (still() || held) {
            return;
        }

        if (takeLaunch()) {
            const row = glide.rows.stop;
            const { strip, rest, close } = launchMenu(root.current!, row);
            launching.current = { row, strip, close };

            return () => {
                launching.current = null;
                close();
                [...strip, ...rest].forEach((a) => a.cancel());
            };
        }

        const enter = (selector: string, delay: number) =>
            [...root.current!.querySelectorAll(selector)].flatMap((e) => [
                e.animate(
                    { scale: ['1.5', '1'] },
                    {
                        duration: 675,
                        delay,
                        easing: 'cubic-bezier(.1, .7, .2, 1)',
                        fill: 'backwards',
                    },
                ),
                // No end value: it fades to whatever paint() has set.
                e.animate([{ opacity: 0 }, {}], { duration: 280, delay, fill: 'backwards' }),
            ]);

        // Titles first; the strip follows once they are 70% of the way, which this easing reaches
        // after 130 ms. Only the selected row is visible.
        const nth = `:nth-child(${glide.rows.stop + 1})`;

        const zoom = [
            ...enter('.sm-titles', 0),
            ...enter(`:is(.sm-icons, .sm-window, .sm-labels) > div${nth}`, 130),
        ];

        return () => zoom.forEach((a) => a.cancel());
    }, [held]);

    /** "rush" marks a held key or a spinning wheel, which stop at the ends instead of wrapping. */
    const step = (axis: 'x' | 'y', dir: number, rush = false) => {
        if (leaving.current) {
            return;
        }

        const g = axis === 'y' ? glide.rows : across(live.current[glide.rows.stop]);
        const to = g.stop + dir;

        if (to < 0 || to >= g.count) {
            if (axis === 'y' && !rush) {
                wrap(dir);
            }

            return;
        }

        g.to(to);
        void sound('move');
        run();
        sync();
    };

    // Rows come and go (Now Playing); keep the same one selected.
    useLayoutEffect(() => {
        if (root.current) {
            cached.current = collectRows(root.current);
        }

        const kept = rows.findIndex((r) => r.id === place.row);
        glide.rows.count = rows.length;
        glide.rows.to(kept >= 0 ? kept : Math.min(glide.rows.stop, rows.length - 1));

        if (kept >= 0) {
            glide.rows.pos = glide.rows.target;
        }

        paint(true);
        sync();
        run();
    }, [rows]);

    useEffect(() => {
        const onResize = () => paint(true);
        window.addEventListener('resize', onResize);

        return () => window.removeEventListener('resize', onResize);
    }, []);

    useEffect(() => {
        const el = root.current!;
        let from = 0;
        let past = 0;
        let done = false;
        let lastNotch = 0;
        let heard = 0;

        const g = (axis: 'x' | 'y') =>
            axis === 'y' ? glide.rows : across(live.current[glide.rows.stop]);

        const per = (axis: 'x' | 'y') => (axis === 'y' ? 120 : 200) * unit();

        const stop = gestures(el, {
            begin: (axis) => {
                from = g(axis).pos;
                past = 0;
                done = leaving.current;
                heard = g(axis).stop;
            },
            move: (axis, travelled) => {
                if (done) {
                    return;
                }

                const s = g(axis);
                const to = from + travelled / per(axis);
                s.drag(to);
                // Only a pull that began on the outermost row wraps; a long fling just stops at the
                // end.
                const last = s.count - 1;

                past = 0;

                if (axis === 'y' && to < 0 && from < 0.5) {
                    past = to;
                } else if (axis === 'y' && to > last && from > last - 0.5) {
                    past = to - last;
                }

                if (Math.abs(past) > 0.8) {
                    done = true;
                    wrap(Math.sign(past));

                    return;
                }

                if (s.stop !== heard) {
                    heard = s.stop;
                    void sound('move');
                }

                run();
                paint();
            },
            end: (axis, velocity) => {
                if (done) {
                    return;
                }

                g(axis).release(velocity / per(axis));

                if (Math.abs(past) > 0.35) {
                    return wrap(Math.sign(past));
                }

                run();
                sync();
            },
            notch: (axis, dir) => {
                const now = performance.now();
                step(axis, dir, now - lastNotch < 250);
                lastNotch = now;
            },
        });

        return () => {
            stop();
            cancelAnimationFrame(glide.frame);
            glide.frame = 0;
        };
    }, []);

    const onKeyDown = (e: React.KeyboardEvent) => {
        const dir = DIRS[e.key];

        if (!dir) {
            return;
        }

        e.preventDefault();

        const axis = dir === 'up' || dir === 'down' ? 'y' : 'x';
        const by = dir === 'up' || dir === 'left' ? -1 : 1;
        step(axis, by, e.repeat);
    };

    const select = (r: number, k: number) => {
        glide.rows.to(r);
        across(rows[r]).to(k);
        run();
        sync();
    };

    const launch = () => {
        if (leaving.current) {
            return;
        }

        const row = rows[glide.rows.stop];
        row.actions[across(row).stop].run();
    };

    return (
        <main className="screen start" ref={root} onKeyDown={onKeyDown}>
            <div className="sm-fade">
                <div className="sm-stage">
                    <div className="sm-titles">
                        {rows.map((row, r) => (
                            <h2
                                className="sm-title"
                                data-tap
                                key={row.id}
                                onClick={() => select(r, across(row).stop)}
                            >
                                <span>
                                    <span className="sm-dim">{row.title}</span>
                                    <span className="sm-lit" aria-hidden>
                                        {row.title}
                                    </span>
                                </span>
                            </h2>
                        ))}
                    </div>
                    <div className="sm-icons">
                        {rows.map((row, r) => (
                            <div key={row.id}>
                                {row.actions.map((a, k) => {
                                    const Icon = a.small && START[a.small];

                                    return Icon ? (
                                        <button
                                            key={a.id}
                                            className="sm-action"
                                            tabIndex={-1}
                                            aria-label={a.label}
                                            onClick={() => select(r, k)}
                                        >
                                            <span className="sm-small">
                                                <Icon />
                                            </span>
                                            <span className="sm-name">{a.label}</span>
                                        </button>
                                    ) : (
                                        <span key={a.id} />
                                    );
                                })}
                            </div>
                        ))}
                    </div>
                    <button className="sm-frame" ref={frame} data-nav data-still onClick={launch}>
                        <span className="sm-shadow" aria-hidden />
                        <span className="sm-window">
                            {rows.map((row) => (
                                <div key={row.id}>
                                    {row.actions.map((a) => (
                                        <span className="sm-art" key={a.id}>
                                            {a.art}
                                        </span>
                                    ))}
                                </div>
                            ))}
                        </span>
                        <TileGlass className="glass" />
                        <FocusLoop variant="start" />
                    </button>
                    <div className="sm-labels">
                        {rows.map((row) => (
                            <div key={row.id}>
                                {row.actions.map((a) => (
                                    <span
                                        key={a.id}
                                        className={
                                            row.id === 'playing' ? 'sm-label left' : 'sm-label'
                                        }
                                    >
                                        <b>{a.label}</b>
                                        {a.detail && <em>{a.detail}</em>}
                                    </span>
                                ))}
                            </div>
                        ))}
                    </div>
                </div>
            </div>
            {error && <p className="notice low">{error}</p>}
            <div className="sm-clock">
                <Clock />
                <Orb />
            </div>
        </main>
    );
}
