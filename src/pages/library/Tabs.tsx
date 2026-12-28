import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { DIRS, moveFocus } from '../../input/focus';
import { gestures } from '../../input/gestures';
import { still } from '../../lib/motion';
import { answerTabs } from '../../lib/tabSteps';
import { sound } from '../../lib/sound';
import { unit } from '../../lib/unit';
import { Pivot } from './types';

interface Spring {
    pos: number;
    target: number;
    v: number;
}

interface TabMotion {
    x: Spring;
    size: Spring;
}

/** Critically damped spring; matches the 600 ms pivot glide of the original. */
const STIFFNESS = 10;

/** How long to wait after the last step before loading the newly chosen tab. */
const SETTLE = 250;

const sizeOf = (i: number, active: number) => (i === active ? 1.18 : 1);

function stepSpring(s: Spring, dt: number, epsilon: number) {
    const x = s.pos - s.target;
    const k = (s.v + STIFFNESS * x) * dt;
    const decay = Math.exp(-STIFFNESS * dt);
    s.v = (s.v - STIFFNESS * k) * decay;
    s.pos = s.target + (x + k) * decay;

    if (Math.abs(s.pos - s.target) < epsilon && Math.abs(s.v) < epsilon * 20) {
        s.pos = s.target;
        s.v = 0;

        return true;
    }

    return false;
}

/**
 * The selected tab always stands in the same place, above the first column; the row of tabs slides
 * past it.
 */
export function Tabs(p: { tabs: Pivot[]; active: Pivot; onPick: (id: string) => void }) {
    const box = useRef<HTMLElement>(null);
    const strip = useRef<HTMLDivElement>(null);
    const at = Math.max(0, p.tabs.indexOf(p.active));
    const tabsKey = p.tabs.map((t) => t.id).join('\0');

    /** Which tab is currently highlighted on the strip; the page loads once stepping settles. */
    const [shown, setShown] = useState(at);
    const shownRef = useRef(shown);
    shownRef.current = shown;

    const atRef = useRef(at);
    atRef.current = at;

    const tabsRef = useRef(p.tabs);
    tabsRef.current = p.tabs;

    const onPickRef = useRef(p.onPick);
    onPickRef.current = p.onPick;

    const motion = useRef<TabMotion[]>([]);
    const frame = useRef({ id: 0, last: 0 });
    const pending = useRef<number | null>(null);
    const timer = useRef(0);
    const lastShown = useRef(shown);
    const lastTabsKey = useRef(tabsKey);
    const motionTabsKey = useRef(tabsKey);

    const tabs = () => [...strip.current!.children] as HTMLElement[];

    const cancelCommit = () => {
        if (timer.current) {
            window.clearTimeout(timer.current);
            timer.current = 0;
        }

        pending.current = null;
    };

    const commit = (to: number) => {
        cancelCommit();
        const target = tabsRef.current[to];

        if (target && to !== atRef.current) {
            onPickRef.current(target.id);
        }
    };

    const flush = () => {
        if (pending.current !== null) {
            commit(pending.current);
        }
    };

    const stopMotion = () => {
        if (frame.current.id) {
            cancelAnimationFrame(frame.current.id);
            frame.current.id = 0;
        }
    };

    const place = (index: number) => {
        // The size watcher may still call once after the tabs are gone.
        if (!strip.current) {
            return;
        }

        const all = tabs();
        const current = all[index];

        if (!current) {
            return;
        }

        const x = -current.offsetLeft / unit();
        strip.current.style.transform = `translateX(calc(${x} * var(--u)))`;
    };

    const clearStyles = (all: HTMLElement[]) => {
        for (const el of all) {
            el.style.translate = '';
            el.style.scale = '';
        }
    };

    const paint = () => {
        if (!strip.current) {
            return;
        }

        const all = tabs();
        const u = unit();

        for (let i = 0; i < all.length; i++) {
            const m = motion.current[i];

            if (!m) {
                continue;
            }

            const dx = (m.x.pos - m.x.target) * u;
            const scale = m.size.pos / m.size.target;
            all[i].style.translate = `${dx}px`;
            all[i].style.scale = String(scale);
        }
    };

    const run = () => {
        const f = frame.current;

        if (f.id) {
            return;
        }

        f.last = performance.now();

        const tick = (now: number) => {
            const dt = Math.min(0.04, Math.max(0, (now - f.last) / 1000));
            f.last = now;
            let settled = true;

            for (const m of motion.current) {
                const xDone = stepSpring(m.x, dt, 0.05);
                const sizeDone = stepSpring(m.size, dt, 0.0005);

                if (!xDone || !sizeDone) {
                    settled = false;
                }
            }

            if (settled) {
                f.id = 0;

                if (strip.current) {
                    clearStyles(tabs());
                }

                return;
            }

            paint();
            f.id = requestAnimationFrame(tick);
        };

        f.id = requestAnimationFrame(tick);
    };

    // Sync with external route changes (e.g. browser back/forward) or a new list of tabs.
    useEffect(() => {
        if (lastTabsKey.current !== tabsKey) {
            lastTabsKey.current = tabsKey;
            cancelCommit();
            shownRef.current = at;
            setShown(at);

            return;
        }

        if (pending.current === null && shownRef.current !== at) {
            shownRef.current = at;
            setShown(at);
        }
    }, [at, tabsKey]);

    useLayoutEffect(() => {
        const all = tabs();
        const current = all[shown];

        if (!current) {
            return;
        }

        place(shown);
        const u = unit();
        const origin = current.offsetLeft;
        const changed = lastShown.current !== shown;

        if (changed && box.current!.contains(document.activeElement)) {
            current.focus({ preventScroll: true });
        }

        const reset =
            motionTabsKey.current !== tabsKey || motion.current.length !== all.length || still();

        if (reset) {
            stopMotion();

            motion.current = all.map((el, i) => {
                const x = (el.offsetLeft - origin) / u;
                const size = sizeOf(i, shown);

                return {
                    x: { pos: x, target: x, v: 0 },
                    size: { pos: size, target: size, v: 0 },
                };
            });

            clearStyles(all);
            lastShown.current = shown;
            motionTabsKey.current = tabsKey;

            return;
        }

        if (!changed) {
            return;
        }

        lastShown.current = shown;

        // From now on the arrows wait for the tab to arrive.
        box.current!.dataset.moved = '';

        for (let i = 0; i < all.length; i++) {
            motion.current[i].x.target = (all[i].offsetLeft - origin) / u;
            motion.current[i].size.target = sizeOf(i, shown);
        }

        paint();
        run();
    }, [shown, tabsKey]);

    // Text changes width when its font arrives or the window is resized.
    useEffect(() => {
        const onResize = () => {
            if (!strip.current) {
                return;
            }

            const all = tabs();
            const active = shownRef.current;
            const current = all[active];

            if (!current) {
                return;
            }

            place(active);
            const u = unit();
            const origin = current.offsetLeft;
            const resting = !frame.current.id;

            for (let i = 0; i < all.length; i++) {
                const m = motion.current[i];

                if (!m) {
                    continue;
                }

                const target = (all[i].offsetLeft - origin) / u;
                m.x.target = target;

                if (resting) {
                    m.x.pos = target;
                    m.x.v = 0;
                }
            }

            if (!resting) {
                paint();
            }
        };

        const watch = new ResizeObserver(onResize);
        watch.observe(strip.current!);

        return () => watch.disconnect();
    }, []);

    useEffect(() => {
        return () => {
            stopMotion();
            cancelCommit();
        };
    }, []);

    const pick = (to: number, immediate = false) => {
        if (to < 0 || to >= tabsRef.current.length || to === shownRef.current) {
            return;
        }

        shownRef.current = to;
        setShown(to);
        void sound('move');

        if (immediate) {
            commit(to);

            return;
        }

        if (timer.current) {
            window.clearTimeout(timer.current);
            timer.current = 0;
        }

        if (to === atRef.current) {
            pending.current = null;

            return;
        }

        pending.current = to;
        timer.current = window.setTimeout(() => commit(to), SETTLE);
    };

    const live = useRef(pick);
    live.current = pick;

    // Not while something stands in front of the page.
    useEffect(() => {
        answerTabs((by) => {
            if (!box.current!.closest('[inert]')) {
                live.current(shownRef.current + by);
            }
        });

        return () => answerTabs(null);
    }, []);

    useEffect(() => {
        let used = 0;

        return gestures(box.current!, {
            begin: () => {
                used = 0;
            },
            move: (_axis, travelled) => {
                const steps = Math.trunc(travelled / (110 * unit()));

                if (steps === used) {
                    return;
                }

                live.current(shownRef.current + Math.sign(steps - used));
                used = steps;
            },
            end: () => {},
            notch: (_axis, dir) => live.current(shownRef.current + dir),
        });
    }, []);

    const onKeyDown = (e: React.KeyboardEvent) => {
        const dir = DIRS[e.key];

        if (dir === 'down' || e.key === 'Enter') {
            flush();

            return;
        }

        if (dir !== 'left' && dir !== 'right') {
            return;
        }

        e.preventDefault();
        pick(shownRef.current + (dir === 'left' ? -1 : 1));
    };

    const onClick = (i: number) => {
        if (i === shown) {
            if (pending.current !== null) {
                flush();
            } else {
                moveFocus('down');
            }
        } else {
            pick(i, true);
        }
    };

    return (
        <nav className="lib-tabs" ref={box} data-group onKeyDown={onKeyDown}>
            <div className="lib-strip" ref={strip}>
                {p.tabs.map((t, i) => (
                    <button
                        key={t.id}
                        data-nav
                        data-current={i === shown || undefined}
                        className={i === shown ? 'active' : ''}
                        onClick={() => onClick(i)}
                    >
                        {t.label}
                    </button>
                ))}
            </div>
        </nav>
    );
}
