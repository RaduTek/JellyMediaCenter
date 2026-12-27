import { exp, log, sCurve, Tracks } from '../../lib/keyframes';

/** The animations of the original's dialogs, under their names there. */

/** Menu.Horizontal.Show: a small sliver that grows up and down, then to both sides. */
export const PANEL_SHOW: Tracks = {
    scale: [
        [0, 0.1],
        [0.1, 0.1, exp(0.25)],
        [0.19, [0.1, 1], log(4)],
        [0.3, [0.9, 1], log(4)],
        [0.4, 1],
    ],
    opacity: [
        [0, 0, exp(0.5)],
        [0.19, 1],
    ],
};

/** Menu.Hide */
export const PANEL_HIDE: Tracks = {
    scale: [
        [0, 1, exp()],
        [0.25, 0.65],
    ],
    opacity: [
        [0, 1, exp()],
        [0.25, 0],
    ],
};

/** MenuContent.Show */
export const CONTENT_SHOW: Tracks = {
    opacity: [
        [0, 0],
        [0.4, 0, exp()],
        [0.65, 1],
    ],
};

/** MenuItem.Horizontal.Show */
export const BUTTON_SHOW: Tracks = {
    position: [
        [0, [-100, 0]],
        [0.3, [-100, 0], log()],
        [0.45, [0, 0]],
    ],
    opacity: [
        [0, 0],
        [0.25, 0, exp()],
        [0.5, 1],
    ],
};

/** MenuItem.Hide */
export const BUTTON_HIDE: Tracks = {
    opacity: [
        [0, 1, sCurve()],
        [0.25, 0],
    ],
};
