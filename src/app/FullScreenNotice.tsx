import { useState } from 'react';
import { CheckBox } from '../components/check-box/CheckBox';
import { Defs, FullScreenBall } from '../icons';
import { swoosh } from '../input/press';
import { useFlag } from '../lib/flag';
import { canFullscreen, enterFullscreen } from '../lib/fullscreen';
import { canInstall, install, INSTALL_BY_HAND } from '../lib/install';
import { sound } from '../lib/sound';
import { wait } from '../lib/wait';
import { showFullScreenNotice } from '../lib/fullScreenNotice';
import { Backdrop } from './Backdrop';

const REASON = 'Jelly Media Center looks best on your device with the whole screen to itself.';
const INSTALLED = 'From now on, open Jelly Media Center from your home screen.';

/** Milliseconds the screen takes to turn black. The same as in full-screen-notice.css. */
const FADE = 400;
/** It stays black for this long in full screen, while the browser settles into its new size. */
const SETTLE = 700;

/** Comes before the intro on phones: offers to install the app and to use the full screen. */
export function FullScreenNotice({ onDone }: { onDone: () => void }) {
    const shown = useFlag(showFullScreenNotice);
    const [installed, setInstalled] = useState(false);
    const [leaving, setLeaving] = useState(false);
    const [message, setMessage] = useState(REASON);

    const onInstall = async () => {
        const outcome = await install().catch(() => 'unavailable');

        if (outcome === 'accepted') {
            setInstalled(true);
            setMessage(INSTALLED);
        } else if (outcome === 'unavailable') {
            setMessage(INSTALL_BY_HAND);
        }
    };

    // The intro begins from black, so the screen turns black first.
    const fadeOut = () => {
        setLeaving(true);

        return wait(FADE);
    };

    // Asked for right away, because browsers only allow it in answer to a tap. It goes on when the
    // browser refuses, too.
    const onFullscreen = async () => {
        await Promise.all([enterFullscreen(), fadeOut()]);
        await wait(SETTLE);
        onDone();
    };

    const onSkip = async () => {
        await fadeOut();
        onDone();
    };

    // The app, which does this for every other page, is not there yet.
    const onClick = (e: React.MouseEvent) => {
        const button = (e.target as Element).closest<HTMLElement>('button');

        if (!button) {
            return;
        }

        void sound('select');

        if (button.matches('.btn')) {
            swoosh(button);
        }
    };

    return (
        <div className="app">
            <Defs aria-hidden />
            <Backdrop />
            <main className="screen full-screen-notice" inert={leaving} onClick={onClick}>
                <header>
                    <img src="./icon.svg" alt="" />
                    <img src="./wmc/intro.name.webp" alt="Jelly Media Center" />
                </header>
                <div className="full-screen-notice-choices">
                    <p role="status">{message}</p>
                    {canFullscreen && (
                        <button
                            className="full-screen-orb"
                            aria-label="Full screen"
                            onClick={onFullscreen}
                        >
                            <FullScreenBall aria-hidden />
                        </button>
                    )}
                    <CheckBox
                        label="Do not show again"
                        on={!shown}
                        onChange={(on) => showFullScreenNotice.set(!on)}
                    />
                    <div className="full-screen-notice-buttons">
                        {canInstall && !installed && (
                            <button className="btn" onClick={onInstall}>
                                Install App
                            </button>
                        )}
                        <button className="btn" onClick={onSkip}>
                            Skip
                        </button>
                    </div>
                </div>
            </main>
            {leaving && <div className="full-screen-notice-fade" />}
        </div>
    );
}
