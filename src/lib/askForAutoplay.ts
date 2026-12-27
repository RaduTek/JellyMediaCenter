import { autoplayAllowed } from './autoplay';
import { ask } from './dialog';
import { createFlag } from './flag';
import { go } from './router';

/** Whether to tell when autoplay is blocked. "Don't show again" and the help change it. */
export const showAutoplayNotice = createFlag('jmc.autoplayNotice', true);

/** The page of the help about it. */
export const AUTOPLAY_TOPIC = 'autoplay';

const MESSAGE =
    'Your browser does not let this site play sound by itself, so the intro is silent. ' +
    'For the best experience, allow autoplay of audio and video for this site.';

let asked = false;

/** Asks for autoplay if it is blocked, once each time the app opens. */
export async function askForAutoplay() {
    if (asked || !showAutoplayNotice.get()) {
        return;
    }

    asked = true;

    // Something else may have been opened already.
    if ((await autoplayAllowed()) || document.querySelector('[data-modal]')) {
        return;
    }

    ask({
        title: 'Autoplay is blocked',
        message: MESSAGE,
        option: {
            label: "Don't show again",
            onChange: (on) => showAutoplayNotice.set(!on),
        },
        choices: [{ label: 'OK' }, { label: 'Help', run: () => go('help', AUTOPLAY_TOPIC) }],
        first: 0,
    });
}
