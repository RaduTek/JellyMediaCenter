import { easeIn, exp, log, playTracks, Tracks } from '../../lib/keyframes';

/**
 * How the start menu comes in at the end of the intro, copied like the intro itself from the markup
 * of Windows Media Center. Times are in seconds from the moment the menu is released.
 */
const TITLE: Tracks = {
    scale: [
        [0.3, 2, easeIn(1, 0.4)],
        [0.8, 1],
    ],
    opacity: [
        [0.3, 0, exp(0.5)],
        [0.35, 0.3, log(0.5)],
        [0.8, 1],
    ],
};

/** Titles follow one another, from the selected one outwards. */
const TITLE_STEP = 0.067;

const FRAME: Tracks = {
    scale: [
        [0.1, 0.2, easeIn(1, 0.8)],
        [0.9, 1],
    ],
    opacity: [
        [0.1, 0, log(0.5)],
        [0.9, 1],
    ],
};

/** The parts of the frame, but not the artwork in it, which belongs to the strip. */
const FRAME_PARTS = '.sm-frame > :not(.sm-window):not(.sm-shadow)';

const STRIP: Tracks = {
    scale: [
        [0.45, 1.25, easeIn(2, 0.4)],
        [1.25, 1],
    ],
    opacity: [
        [0.45, 0, log(0.5)],
        [1.25, 1],
    ],
};

const CLOCK: Tracks = {
    opacity: [
        [0.633, 0, log()],
        [1.167, 1],
    ],
};

/** The artwork is larger than the frame at first, and the shadow has nothing to fall from. */
function openFrame(root: HTMLElement) {
    const shadow = root.querySelector('.sm-shadow')!;
    root.dataset.launching = '';

    const drop = shadow.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 450,
        delay: 450,
        fill: 'backwards',
    });

    const close = () => {
        delete root.dataset.launching;
    };

    return { shadow: drop, close };
}

/**
 * Everything gives way to the styles of the menu when it ends, which fade the rows as one moves
 * between them. "strip" is what has to end early when that happens before.
 */
export function launch(root: HTMLElement, selected: number) {
    const play = (selector: string, tracks: Tracks) =>
        [...root.querySelectorAll(selector)].map((e) => playTracks(e, tracks, 0, 'backwards'));

    // The fade that every page comes in with would lie on top of all this.
    root.getAnimations().forEach((a) => a.finish());

    const titles = [...root.querySelectorAll('.sm-title > span')].map((e, i) =>
        playTracks(e, TITLE, Math.abs(i - selected) * TITLE_STEP, 'backwards'),
    );

    // Only the selected row has a strip to show.
    const nth = `:nth-child(${selected + 1})`;
    const { shadow, close } = openFrame(root);
    const strip = play(`:is(.sm-icons, .sm-window, .sm-labels) > div${nth}`, STRIP);

    if (strip[0]) {
        strip[0].onfinish = close;
        strip[0].oncancel = close;
    } else {
        close();
    }

    const rest = [...titles, shadow, ...play(FRAME_PARTS, FRAME), ...play('.sm-clock > *', CLOCK)];

    return { strip, rest, close };
}
