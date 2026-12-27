const MODIFIERS = ['Shift', 'Control', 'Alt', 'Meta'];

/** Keys that belong to the browser or the system, such as F5 or Ctrl+R. */
const isForeign = (e: KeyboardEvent) =>
    e.ctrlKey || e.altKey || e.metaKey || MODIFIERS.includes(e.key) || /^F\d+$/.test(e.key);

/**
 * Keeps keys, clicks and taps from the page and reports them instead. Returns what ends it. It has
 * to be called before others listen on the window.
 */
export function swallowInput(onInput: () => void) {
    const swallow = (e: Event) => {
        e.preventDefault();
        e.stopImmediatePropagation();
    };

    const onKey = (e: KeyboardEvent) => {
        if (isForeign(e)) {
            return;
        }

        swallow(e);
        onInput();
    };

    const onClick = (e: MouseEvent) => {
        swallow(e);
        onInput();
    };

    window.addEventListener('keydown', onKey, true);
    window.addEventListener('click', onClick, true);
    window.addEventListener('contextmenu', swallow, true);

    return () => {
        window.removeEventListener('keydown', onKey, true);
        window.removeEventListener('click', onClick, true);
        window.removeEventListener('contextmenu', swallow, true);
    };
}
