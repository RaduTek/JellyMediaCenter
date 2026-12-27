import { useEffect, useRef } from 'react';
import { hideOverlay, overlayAtPress } from '../../input/mode';

const INTERACTIVE = 'button, input, [role="slider"], [data-tap], [data-modal]';

/**
 * A tap or click beside everything interactive hides the on-screen controls. The other way round
 * needs nothing here, because every press brings them up.
 */
export function useTapToHide(p: {
    /** The press means something else, for example closing what is open. */
    blocked?: boolean;
    /** Milliseconds to wait for a second click, where a double click has a meaning. */
    wait?: number;
    onHide?: () => void;
}) {
    const timer = useRef(0);
    const hides = useRef(false);

    useEffect(() => () => clearTimeout(timer.current), []);

    const hide = () => {
        hideOverlay();
        p.onHide?.();
    };

    const onPointerDown = (e: React.PointerEvent) => {
        clearTimeout(timer.current);
        const beside = !(e.target as Element).closest(INTERACTIVE);
        hides.current = beside && !p.blocked && overlayAtPress();
    };

    const onClick = (e: React.MouseEvent) => {
        // The second click of a double click, or one that opened something by being held.
        if (!hides.current || p.blocked || e.detail > 1) {
            return;
        }

        hides.current = false;
        timer.current = window.setTimeout(hide, p.wait ?? 0);
    };

    return { onPointerDown, onClick };
}
