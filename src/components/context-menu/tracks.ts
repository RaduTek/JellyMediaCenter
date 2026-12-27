import { exp, log, Tracks } from '../../lib/keyframes';

/**
 * How the original's menus open, under their names there. They close like its dialogs, see
 * dialog/tracks.ts.
 */

/** Menu.Vertical.Show: a thin strip that grows to both sides, then up and down. */
export const PANEL_SHOW: Tracks = {
    scale: [
        [0, [0.25, 0.1]],
        [0.1, [0.25, 0.1], log(0.25)],
        [0.19, [1, 0.1], log(4)],
        [0.3, [1, 0.9], log(4)],
        [0.4, 1],
    ],
    opacity: [
        [0, 0, log(0.5)],
        [0.19, 0.5],
        [0.3, 1],
    ],
};

/** MenuItem.Show */
export const ITEM_SHOW: Tracks = {
    opacity: [
        [0, 0],
        [0.25, 0, exp()],
        [0.5, 1],
    ],
};
