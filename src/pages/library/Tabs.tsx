import { useEffect, useLayoutEffect, useRef } from 'react';
import { DIRS, moveFocus } from '../../input/focus';
import { gestures } from '../../input/gestures';
import { still } from '../../lib/motion';
import { answerTabs } from '../../lib/tabSteps';
import { sound } from '../../lib/sound';
import { unit } from '../../lib/unit';
import { TRAVEL } from './travel';
import { Pivot } from './types';

/**
 * The selected tab always stands in the same place, above the first column; the row of tabs slides
 * past it.
 */
export function Tabs(p: { tabs: Pivot[]; active: Pivot; onPick: (id: string) => void }) {
    const box = useRef<HTMLElement>(null);
    const strip = useRef<HTMLDivElement>(null);
    const at = p.tabs.indexOf(p.active);
    /** Where the last key press went; the page itself follows a moment later. */
    const here = useRef(at);
    /**
     * What the tabs looked like just before a change: distance from the fixed place, and text size.
     */
    const before = useRef<{ x: number; size: number }[]>([]);
    const moving = useRef<Animation[]>([]);
    const shownAt = useRef(at);

    const tabs = () => [...strip.current!.children] as HTMLElement[];
    const sizeOf = (i: number, active: number) => (i === active ? 1.18 : 1);

    const look = () => {
        const nav = box.current!.getBoundingClientRect();
        const zoom = nav.height / box.current!.offsetHeight;

        before.current = tabs().map((e, i) => {
            const r = e.getBoundingClientRect();

            return {
                x: (r.left - nav.left) / zoom,
                size: (r.height / zoom / e.offsetHeight) * sizeOf(i, shownAt.current),
            };
        });
    };

    const place = () => {
        // The size watcher may still call once after the tabs are gone.
        if (!strip.current) {
            return;
        }

        const x = -tabs()[here.current].offsetLeft / unit();
        strip.current.style.transform = `translateX(calc(${x} * var(--u)))`;
    };

    useLayoutEffect(() => {
        here.current = at;
        place();

        if (shownAt.current === at) {
            return;
        }

        shownAt.current = at;
        const all = tabs();

        if (box.current!.contains(document.activeElement)) {
            all[at].focus({ preventScroll: true });
        }

        moving.current.forEach((a) => a.cancel());

        if (still() || !before.current.length) {
            return;
        }

        // From now on the arrows wait for the tab to arrive.
        box.current!.dataset.moved = '';

        moving.current = all.map((e, i) => {
            const { x, size } = before.current[i];

            return e.animate(
                {
                    translate: [`${x - (e.offsetLeft - all[at].offsetLeft)}px`, '0px'],
                    scale: [String(size / sizeOf(i, at)), '1'],
                },
                TRAVEL,
            );
        });
    }, [at]);

    // Text changes width when its font arrives or the window is resized.
    useEffect(() => {
        const watch = new ResizeObserver(place);
        watch.observe(strip.current!);

        return () => watch.disconnect();
    }, []);

    const pick = (to: number) => {
        if (to < 0 || to >= p.tabs.length || to === here.current) {
            return;
        }

        look();
        here.current = to;
        void sound('move');
        p.onPick(p.tabs[to].id);
    };

    const live = useRef(pick);
    live.current = pick;

    // Not while something stands in front of the page.
    useEffect(() => {
        answerTabs((by) => {
            if (!box.current!.closest('[inert]')) {
                live.current(here.current + by);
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

                live.current(here.current + Math.sign(steps - used));
                used = steps;
            },
            end: () => {},
            notch: (_axis, dir) => live.current(here.current + dir),
        });
    }, []);

    const onKeyDown = (e: React.KeyboardEvent) => {
        const dir = DIRS[e.key];

        if (dir !== 'left' && dir !== 'right') {
            return;
        }

        e.preventDefault();
        pick(here.current + (dir === 'left' ? -1 : 1));
    };

    const onClick = (i: number) => {
        if (i === at) {
            moveFocus('down');
        } else {
            pick(i);
        }
    };

    return (
        <nav className="lib-tabs" ref={box} data-group onKeyDown={onKeyDown}>
            <div className="lib-strip" ref={strip}>
                {p.tabs.map((t, i) => (
                    <button
                        key={t.id}
                        data-nav
                        data-current={i === at || undefined}
                        className={i === at ? 'active' : ''}
                        onClick={() => onClick(i)}
                    >
                        {t.label}
                    </button>
                ))}
            </div>
        </nav>
    );
}
