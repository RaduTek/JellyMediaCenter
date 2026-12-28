import { useLayoutEffect, useRef } from 'react';
import { afterSwoosh } from '../../input/press';
import { tick } from '../../lib/haptics';
import { sound } from '../../lib/sound';
import { controlsLift } from '../../lib/controls';
import { playTracks } from '../../lib/keyframes';
import { still } from '../../lib/motion';
import { screenSize } from '../../lib/screen';
import { unit } from '../../lib/unit';
import { BUTTON_HIDE, PANEL_HIDE } from '../dialog/tracks';
import { copyOf } from './copyOf';
import { endOf } from './endOf';
import { closeMenu, Entry, getMenu, OpenMenu } from './menu';
import { ITEM_SHOW, PANEL_SHOW } from './tracks';

export function Panel({ shown: { el, sections, at, closing } }: { shown: OpenMenu }) {
    const root = useRef<HTMLDivElement>(null);
    const item = useRef<HTMLDivElement>(null);
    const panel = useRef<HTMLDivElement>(null);

    useLayoutEffect(() => {
        const u = unit();
        const now = el.getBoundingClientRect();
        // Where the screen begins, when it does not fill the window.
        const screen = root.current!.getBoundingClientRect();
        const w = el.offsetWidth;
        const h = el.offsetHeight;
        const pop = Number(getComputedStyle(el).getPropertyValue('--pop')) || 1;
        // The cover may still be growing; aim for where it ends, and somewhat closer than that.
        const scale = pop * (w > 400 * u ? 1.02 : 1.09);
        const x = now.left - screen.left + now.width / 2;
        const y = now.top - screen.top + now.height / 2;
        // From the middle to where it ends, at its own size.
        const reach = ((endOf(el) - now.left - now.width / 2) * w) / now.width;
        const front = item.current!;
        front.replaceChildren(copyOf(el));

        // In a grid the frame is not a part of the cover, but goes with it.
        const selector = el.closest('.gallery')?.querySelector<HTMLElement>('.gallery-selector');
        const frame = selector?.querySelector<HTMLElement>('.selection-frame');

        if (frame) {
            front.append(copyOf(frame));
        }

        front.style.left = `${x - w / 2}px`;
        front.style.top = `${y - h / 2}px`;
        front.style.width = `${w}px`;
        front.style.height = `${h}px`;
        front.style.setProperty('--from', String(now.width / w));
        front.style.setProperty('--to', String(scale));

        const lifted = selector ? [el, selector] : [el];
        lifted.forEach((element) => element.setAttribute('data-lifted', ''));

        // Beside the item where there is room, otherwise over the far end of it.
        const box = panel.current!;
        const gap = 16 * u;
        const edge = 36 * u;
        const right = x + reach * scale + gap;
        const left = x - (w * scale) / 2 - gap - box.offsetWidth;
        const far = screenSize.width - edge - box.offsetWidth;
        let place = far;

        if (right <= far) {
            place = right;
        } else if (left >= edge) {
            place = left;
        }

        // Level with the middle of the item, but clear of the transport controls at the bottom.
        const middle = y - box.offsetHeight / 2;
        const lowest = screenSize.height - 62 * u - controlsLift() - box.offsetHeight;
        const top = Math.max(edge, Math.min(middle, lowest));

        box.style.left = `${place}px`;
        box.style.top = `${top}px`;
        box.querySelector('button')?.focus({ preventScroll: true });

        window.addEventListener('resize', closeMenu);

        return () => {
            window.removeEventListener('resize', closeMenu);
            lifted.forEach((element) => element.removeAttribute('data-lifted'));
        };
    }, []);

    // The page can be used again while the menu is still fading.
    useLayoutEffect(() => {
        if (closing && el.isConnected && !el.closest('[inert]')) {
            el.focus({ preventScroll: true });
        }
    }, [closing]);

    useLayoutEffect(() => {
        if (still()) {
            return;
        }

        const box = panel.current!;
        const items = [...box.querySelectorAll('button')];

        const animations = [
            playTracks(box, closing ? PANEL_HIDE : PANEL_SHOW),
            ...items.map((entry) => playTracks(entry, closing ? BUTTON_HIDE : ITEM_SHOW)),
        ];

        return () => animations.forEach((animation) => animation.cancel());
    }, [closing]);

    const choose = (entry: Entry) =>
        afterSwoosh(async () => {
            const now = getMenu();

            // Dismissed in the meantime.
            if (!now || now.closing) {
                return;
            }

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

    const onClick = (e: React.MouseEvent) => {
        if (!panel.current!.contains(e.target as Node)) {
            tick();
            dismiss();
        }
    };

    // A long press may be reported a second time by the browser itself.
    const onContextMenu = () => {
        if (performance.now() - at > 800) {
            dismiss();
        }
    };

    return (
        <div
            ref={root}
            className={closing ? 'ctx closing' : 'ctx'}
            inert={closing}
            onClick={onClick}
            onContextMenu={onContextMenu}
        >
            <div className="ctx-item" ref={item} aria-hidden />
            <div className="ctx-panel" ref={panel} data-modal role="menu">
                {sections.map((entries, i) => (
                    <div key={i} role="group">
                        {entries.map((entry) => (
                            <button
                                key={entry.label}
                                className="btn"
                                data-nav
                                role="menuitem"
                                onClick={() => choose(entry)}
                            >
                                {entry.label}
                            </button>
                        ))}
                    </div>
                ))}
            </div>
        </div>
    );
}
