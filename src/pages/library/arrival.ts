import { easeIn, exp, log, Tracks } from '../../lib/keyframes';

/**
 * How the title, tabs and actions of a library page enter or return, after BrowseAnimations.mcml.
 * Times are shifted to remove the original's leaving-page wait.
 */
export const TITLE_ENTER: Tracks = {
    position: [
        [0, [-50, 0], easeIn(1, 0.5)],
        [0.533, [0, 0]],
    ],
    opacity: [
        [0, 0],
        [0.533, 1],
    ],
};

export const TITLE_RETURN: Tracks = {
    position: [
        [0, [50, 0], log()],
        [0.2, [0, 0]],
    ],
    scale: [
        [0, 1.2, log()],
        [0.2, 1],
    ],
    opacity: [
        [0, 0, exp()],
        [0.2, 1],
    ],
};

export const TABS_ENTER: Tracks = {
    position: [
        [0.433, [400, 0], easeIn(3, 0.2)],
        [1.033, [0, 0]],
    ],
    opacity: [
        [0.433, 0],
        [0.767, 1],
    ],
};

export const TABS_RETURN: Tracks = {
    scale: [
        [0.133, 1.1, log()],
        [0.3, 1],
    ],
    opacity: [
        [0.133, 0, exp()],
        [0.3, 1],
    ],
};

export const ACTIONS_ENTER: Tracks = {
    opacity: [
        [0.6, 0, exp()],
        [1.133, 1],
    ],
};

export const ACTIONS_RETURN: Tracks = {
    opacity: [
        [0.133, 0, exp()],
        [0.3, 1],
    ],
};
