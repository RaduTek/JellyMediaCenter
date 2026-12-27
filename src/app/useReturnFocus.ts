import { useLayoutEffect, useRef } from 'react';

/**
 * Gives the focus back to what opened the deck once it closes, or to the page's current item if
 * that is gone.
 */
export function useReturnFocus(open: boolean) {
    const opener = useRef<Element | null>(null);
    const was = useRef(false);

    // While rendering, because the page behind loses the focus as soon as it becomes inert.
    if (open && !was.current) {
        opener.current = document.activeElement;
    }

    useLayoutEffect(() => {
        const closing = was.current && !open;
        was.current = open;
        const now = document.activeElement;
        const elsewhere = now && now !== document.body && !now.closest('[inert]');

        if (!closing || elsewhere) {
            return;
        }

        const from = opener.current;
        const find = (what: string) => document.querySelector(`.base ${what}`);

        const to =
            from?.isConnected && from.matches('.base [data-nav]')
                ? from
                : (find('[data-current]') ?? find('[data-nav]'));

        (to as HTMLElement | null)?.focus({ preventScroll: true });
    }, [open]);
}
