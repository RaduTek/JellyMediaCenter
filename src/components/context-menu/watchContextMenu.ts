import { askForMenu } from '../../input/askForMenu';
import { getMenu } from './menu';

/**
 * Keeps the browser's own menu away everywhere, and makes a long press count as asking for ours.
 */
export function watchContextMenu() {
    let press: { id: number; x: number; y: number; timer: number } | null = null;
    let swallow = false;

    const cancel = () => {
        clearTimeout(press?.timer);
        press = null;
    };

    const down = (e: PointerEvent) => {
        cancel();
        swallow = false;

        if (e.pointerType === 'mouse' || !e.isPrimary) {
            return;
        }

        const target = e.target as Element;

        const timer = window.setTimeout(() => {
            press = null;
            const at = { bubbles: true, cancelable: true, clientX: e.clientX, clientY: e.clientY };
            target.dispatchEvent(new MouseEvent('contextmenu', at));

            if (!getMenu()) {
                return;
            }

            // This finger is done: it neither drags the page nor opens the item when it is lifted.
            target.dispatchEvent(
                new PointerEvent('pointercancel', { ...at, pointerId: e.pointerId }),
            );

            swallow = true;
        }, 550);

        press = { id: e.pointerId, x: e.clientX, y: e.clientY, timer };
    };

    const move = (e: PointerEvent) => {
        if (press?.id !== e.pointerId) {
            return;
        }

        const moved = Math.hypot(e.clientX - press.x, e.clientY - press.y);

        if (moved > 9) {
            cancel();
        }
    };

    const up = (e: PointerEvent) => {
        cancel();

        if (e.isTrusted) {
            setTimeout(() => {
                swallow = false;
            }, 100);
        }
    };

    const click = (e: MouseEvent) => {
        if (!swallow) {
            return;
        }

        swallow = false;
        e.preventDefault();
        e.stopPropagation();
    };

    const block = (e: Event) => e.preventDefault();

    // Browsers turn these keys into a contextmenu event at different moments, or not at all. A
    // second one does no harm.
    const key = (e: KeyboardEvent) => {
        if (e.key !== 'ContextMenu' && !(e.key === 'F10' && e.shiftKey)) {
            return;
        }

        e.preventDefault();

        if (!e.repeat) {
            askForMenu();
        }
    };

    window.addEventListener('keydown', key);
    window.addEventListener('contextmenu', block);
    window.addEventListener('pointerdown', down, true);
    window.addEventListener('pointermove', move, true);
    window.addEventListener('pointerup', up, true);
    window.addEventListener('pointercancel', up, true);
    window.addEventListener('click', click, true);

    return () => {
        cancel();
        window.removeEventListener('keydown', key);
        window.removeEventListener('contextmenu', block);
        window.removeEventListener('pointerdown', down, true);
        window.removeEventListener('pointermove', move, true);
        window.removeEventListener('pointerup', up, true);
        window.removeEventListener('pointercancel', up, true);
        window.removeEventListener('click', click, true);
    };
}
