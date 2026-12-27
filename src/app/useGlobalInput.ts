import { useEffect } from 'react';
import { watchContextMenu } from '../components/context-menu/watchContextMenu';
import { DIRS, moveFocus, pageFocus } from '../input/focus';
import { byTouch, pointerMoved, showOverlay, watchInput } from '../input/mode';
import { swoosh } from '../input/press';
import { runShortcut } from '../input/shortcuts';
import { isAsking } from '../lib/dialog';
import { toggleFullscreen } from '../lib/fullscreen';
import { tick } from '../lib/haptics';
import { back, home } from '../lib/router';
import { sound } from '../lib/sound';
import { player } from '../player/Player';
import { playOrPause } from '../player/actions';

/** Like the Start button, the key does nothing until a dialog is answered. */
function goHome() {
    if (!isAsking()) {
        home();
    }
}

/** Keys and pointer behaviour shared by every screen. Screens may preventDefault to take over. */
export function useGlobalInput() {
    useEffect(() => {
        const unwatch = watchInput();
        const unwatchMenu = watchContextMenu();

        const onKey = (e: KeyboardEvent) => {
            if (e.defaultPrevented || runShortcut(e) || e.ctrlKey || e.metaKey || e.altKey) {
                return;
            }

            const typing = e.target instanceof HTMLInputElement;
            const dir = DIRS[e.key];

            if (dir) {
                if (typing && (dir === 'left' || dir === 'right')) {
                    return;
                }

                e.preventDefault();
                moveFocus(dir);

                return;
            }

            // In a text field Backspace goes back once it is empty, but not while the key is held
            // to clear it.
            const erasing =
                e.target instanceof HTMLInputElement && (e.target.value !== '' || e.repeat);

            if (
                e.key === 'Escape' ||
                e.key === 'BrowserBack' ||
                (e.key === 'Backspace' && !erasing)
            ) {
                e.preventDefault();
                void sound('back');
                back();

                return;
            }

            if (typing) {
                return;
            }

            if (e.key === 'PageDown' || e.key === 'PageUp') {
                const moved = pageFocus(e.key === 'PageDown' ? 1 : -1);

                if (moved) {
                    e.preventDefault();

                    return;
                }
            }

            const media: Record<string, () => void> = {
                MediaPlayPause: () => void playOrPause(),
                MediaStop: () => void player.stop(),
                MediaTrackNext: () => void player.next(),
                MediaTrackPrevious: () => void player.prev(),
                p: () => player.toggle(),
                m: () => player.toggleMute(),
                f: toggleFullscreen,
                '+': () => player.changeVolume(1),
                '-': () => player.changeVolume(-1),
                Home: goHome,
            };

            const action = media[e.key];

            if (action) {
                e.preventDefault();
                action();
            }
        };

        const onMove = (e: MouseEvent) => {
            if (!pointerMoved(e)) {
                return;
            }

            showOverlay();
            const el = (e.target as Element).closest?.<HTMLElement>('[data-nav]');

            // Covers that slide past a mouse are not pointed at, and a tap, which browsers also
            // report as a move, is handled by the gallery and the preview in the corner.
            const tapped = byTouch() && el?.matches('.cover, .inset');
            const passing = el?.closest('[data-moving]') || tapped;

            if (
                el &&
                !passing &&
                !('still' in el.dataset) &&
                el !== document.activeElement &&
                !(document.activeElement instanceof HTMLInputElement)
            ) {
                el.focus({ preventScroll: true });
                void sound('move');
            }
        };

        const onClick = (e: MouseEvent) => {
            // It only selected something.
            if (e.defaultPrevented) {
                return;
            }

            const target = e.target as Element;
            const el = target.closest?.<HTMLElement>('[data-nav]');

            // What cannot be selected with the keys makes no sound, but is felt all the same.
            // "data-tap" marks what does something without being a button.
            if (el) {
                void sound('select');
            } else if (target.closest?.('button, [data-tap]')) {
                tick();
            }

            if (el?.matches('.btn')) {
                swoosh(el);
            }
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
