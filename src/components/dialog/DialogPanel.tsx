import { useLayoutEffect, useRef } from 'react';
import { afterSwoosh } from '../../input/press';
import { Choice, closeDialog, isAsking, OpenDialog } from '../../lib/dialog';
import { playTracks } from '../../lib/keyframes';
import { still } from '../../lib/motion';
import { sound } from '../../lib/sound';
import { keepFocus } from '../overlay/keepFocus';
import { DialogOption } from './DialogOption';
import { BUTTON_HIDE, BUTTON_SHOW, CONTENT_SHOW, PANEL_HIDE, PANEL_SHOW } from './tracks';

/** A held key that opened the dialog must not answer it as well. */
const ignoreHeld = (e: React.KeyboardEvent) => {
    if (e.repeat && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
    }
};

async function answer(choice: Choice) {
    // Dismissed in the meantime.
    if (!isAsking()) {
        return;
    }

    closeDialog();

    try {
        await choice.run?.();
    } catch {
        void sound('error');
    }
}

/** What is selected on the page afterwards: nothing was, when the dialog came by itself. */
function pageTarget(opener: Element | null) {
    const usable = opener instanceof HTMLElement && opener.isConnected;

    if (usable && opener !== document.body) {
        return opener;
    }

    return document.querySelector<HTMLElement>('.base [data-autofocus]');
}

export function DialogPanel({ shown }: { shown: OpenDialog }) {
    const { title, message, option, choices, first, opener, closing } = shown;
    const panel = useRef<HTMLDivElement>(null);
    const content = useRef<HTMLDivElement>(null);
    const buttons = useRef<HTMLDivElement>(null);

    useLayoutEffect(() => {
        if (closing) {
            // The page can be used again while the dialog is still fading.
            pageTarget(opener)?.focus({ preventScroll: true });
        } else {
            const selected = buttons.current!.children[first] as HTMLElement;
            selected.focus({ preventScroll: true });
        }

        if (still()) {
            return;
        }

        const keys = [...buttons.current!.children];

        const animations = closing
            ? [
                  playTracks(panel.current!, PANEL_HIDE),
                  ...keys.map((key) => playTracks(key, BUTTON_HIDE)),
              ]
            : [
                  playTracks(panel.current!, PANEL_SHOW),
                  playTracks(content.current!, CONTENT_SHOW),
                  ...keys.map((key) => playTracks(key, BUTTON_SHOW)),
              ];

        return () => animations.forEach((animation) => animation.cancel());
    }, [closing]);

    return (
        <div className="dialog-layer" inert={closing} onMouseDown={keepFocus}>
            <div
                className="dialog"
                ref={panel}
                data-modal={closing ? undefined : true}
                role="alertdialog"
                aria-modal
                aria-labelledby="dialog-title"
                aria-describedby="dialog-message"
                onKeyDown={ignoreHeld}
            >
                <div className="dialog-face">
                    <div ref={content}>
                        <h2 id="dialog-title">{title}</h2>
                        <p id="dialog-message">{message}</p>
                        {option && <DialogOption {...option} />}
                        <div className="dialog-buttons" ref={buttons}>
                            {choices.map((choice, i) => (
                                <button
                                    key={choice.label}
                                    className="btn"
                                    data-nav
                                    data-autofocus={i === first ? true : undefined}
                                    onClick={() => afterSwoosh(() => void answer(choice))}
                                >
                                    {choice.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
