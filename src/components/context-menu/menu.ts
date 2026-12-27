import { useSyncExternalStore } from 'react';
import { byTouch, usingKeys } from '../../input/mode';
import { interceptBack } from '../../lib/router';
import { sound } from '../../lib/sound';

/**
 * The menu behind the right mouse button, the menu key and a long press. The page steps back, the
 * item it was asked for stays in front, and the panel next to it offers things to do with the item
 * and with its library.
 */
export interface Entry {
    label: string;
    run: () => unknown;
}

export interface OpenMenu {
    /** What was selected on the page. */
    el: HTMLElement;
    sections: Entry[][];
    at: number;
    closing: boolean;
}

/** As long as "Menu.Hide" takes. */
const LEAVE = 250;
let menu: OpenMenu | null = null;
const listeners = new Set<() => void>();

const set = (next: OpenMenu | null) => {
    menu = next;
    listeners.forEach((l) => l());
};

function subscribe(listener: () => void) {
    listeners.add(listener);

    return () => void listeners.delete(listener);
}

export const getMenu = () => menu;

export const useMenu = () => useSyncExternalStore(subscribe, getMenu);

export function closeMenu() {
    if (!menu || menu.closing) {
        return;
    }

    interceptBack(null);
    set({ ...menu, closing: true });
    setTimeout(() => set(null), LEAVE);
}

export function openMenu(el: HTMLElement, sections: Entry[][]) {
    if (menu) {
        return;
    }

    el.focus({ preventScroll: true });
    // Browsers on phones already answer a long press with a click of their own.
    const longPress = byTouch() && !usingKeys();
    void sound('select', !longPress);
    interceptBack(closeMenu);
    set({ el, sections: sections.filter((s) => s.length), at: performance.now(), closing: false });
}
