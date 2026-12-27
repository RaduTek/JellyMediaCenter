import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Clock } from '../../components/clock/Clock';
import { Orb, START, TileGlass } from '../../icons';
import { DIRS } from '../../input/focus';
import { gestures } from '../../input/gestures';
import { Glide } from '../../input/glide';
import { takeLaunch, useEntranceHeld } from '../../lib/entrance';
import { lerp } from '../../lib/math';
import { still } from '../../lib/motion';
import { sound } from '../../lib/sound';
import { u, unit } from '../../lib/unit';
import { actionX, DIM, LIT, rowY } from './layout';
import { launch as launchMenu } from './launch';
import { Row } from './rows';

/** Remembered while the app is open, so returning to the menu lands where you left it. */
const place = { row: '', actions: new Map<string, string>() };

export function Menu({ rows, error }: { rows: Row[]; error?: string }) {
    const root = useRef<HTMLElement>(null);
    const frame = useRef<HTMLButtonElement>(null);
    const leaving = useRef(false);
    const launching = useRef<{ row: number; strip: Animation[] }>(null);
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
    const paint = () => {
        const el = root.current;

        if (!el) {
            return;
        }

        // The strip that is still coming in would not fade with its row.
        if (launching.current && glide.rows.pos !== launching.current.row) {
            launching.current.strip.forEach((a) => a.finish());
            launching.current = null;
        }

        type Paint = (e: HTMLElement, d: number, row: Row) => void;

        const each = (selector: string, fn: Paint) => {
            el.querySelectorAll<HTMLElement>(selector).forEach((e, i) => {
                const row = live.current[i];

                if (row) {
                    fn(e, i - glide.rows.pos, row);
                }
            });
        };

        const near = (d: number) => Math.max(0, 1 - Math.abs(d));
        // Small icons, large artwork and label of a row travel and fade together.
        const shift = (d: number) => rowY(d) - rowY(0);
        const presence = (d: number) => Math.max(0, near(d) * 2 - 1);

        each('.sm-title', (e, d) => {
            const focus = near(d);
            const x = u(lerp(243, 223, focus));
            const y = u(rowY(d));
            const color = DIM.map((c, k) => Math.round(lerp(c, LIT[k], focus)));
            e.style.transform = `translate3d(${x}, calc(${y} - 50%), 0)`;
            e.style.color = `rgb(${color.join(' ')})`;

            // Titles below the selection pass the frame on their way up; they are not seen through
            // it.
            const passing = d > 0 && d < 1;
            const clear = Math.abs(2 * d - 1) * 2 - 0.8;
            e.style.opacity = passing ? String(Math.max(0, Math.min(1, clear))) : '1';
        });

        each('.sm-icons > div', (e, d, row) => {
            const shown = presence(d);
            e.style.opacity = String(shown);
            e.style.pointerEvents = shown > 0.5 ? 'auto' : 'none';
            e.style.transform = `translate3d(0, ${u(rowY(d) + 112)}, 0)`;

            if (!shown) {
                return;
            }

            const { pos } = across(row);

            [...e.children].forEach((child, k) => {
                const x = k - pos;
                const style = (child as HTMLElement).style;
                style.transform = `translate3d(${u(357 + actionX(x))}, 0, 0)`;
                // Only one action stays visible to the left of the selection.
                style.opacity = String(Math.max(0, Math.min(1, 2 + x)));
            });
        });

        // The frame never moves. Sideways, artwork slides through it and is cut off at its edges;
        // up and down it leaves the frame, level with the small icons of its row.
        each('.sm-window > div', (e, d, row) => {
            const { pos } = across(row);
            const shown = presence(d);
            e.style.opacity = String(shown);

            [...e.children].forEach((child, k) => {
                const x = k - pos;
                const style = (child as HTMLElement).style;
                const inside = Math.abs(x) < 1 && shown > 0;
                style.visibility = inside ? 'visible' : 'hidden';

                if (inside) {
                    style.transform = `translate3d(${(x * 100).toFixed(2)}%, ${u(shift(d))}, 0)`;
                }
            });
        });

        each('.sm-labels > div', (e, d, row) => {
            const { pos } = across(row);

            [...e.children].forEach((child, k) => {
                const style = (child as HTMLElement).style;
                style.opacity = String(Math.max(0, near(k - pos) * 2.2 - 1.2) * presence(d));
                style.transform = `translate3d(0, ${u(shift(d))}, 0)`;
            });
        });
    };

    const run = () => {
        if (glide.frame) {
            return;
        }

        glide.last = performance.now();

        const tick = (now: number) => {
            const dt = Math.min(0.04, Math.max(0, (now - glide.last) / 1000));
            glide.last = now;
            const all = [glide.rows, ...glide.actions.values()];
            all.forEach((g) => g.step(dt));
            paint();
            glide.frame = all.every((g) => g.resting || g.held) ? 0 : requestAnimationFrame(tick);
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
        const spare = Math.max(0, (root.current.clientHeight / unit() - 768) / 2);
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
            const { strip, rest } = launchMenu(root.current!, row);
            launching.current = { row, strip };

            return () => {
                launching.current = null;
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
        // after 130 ms.
        const zoom = [
            ...enter('.sm-titles', 0),
            ...enter('.sm-icons > div, .sm-window > div, .sm-labels > div', 130),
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
        const kept = rows.findIndex((r) => r.id === place.row);
        glide.rows.count = rows.length;
        glide.rows.to(kept >= 0 ? kept : Math.min(glide.rows.stop, rows.length - 1));

        if (kept >= 0) {
            glide.rows.pos = glide.rows.target;
        }

        paint();
        sync();
        run();
    }, [rows]);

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
                                <span>{row.title}</span>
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
                        <span className="sm-halo" aria-hidden>
                            <i />
                        </span>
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
                        <span className="sm-sheen" aria-hidden>
                            <i />
                        </span>
                        <span className="sm-rim" aria-hidden>
                            <i />
                        </span>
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
