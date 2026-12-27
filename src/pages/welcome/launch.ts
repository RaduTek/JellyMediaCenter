import { Stop, Tracks } from '../../lib/keyframes';

/** The pictures fly in at the height at which the carousel has them, seen from the middle. */
const HEIGHT = -44;

const across = (stops: [time: number, x: number][]) =>
    stops.map(([time, x]): Stop<[number, number]> => [time, [x, HEIGHT]]);

/** How the last two pictures take their places beside the logo; "side" is -1 for the left one. */
const neighbour = (side: 1 | -1): Tracks => ({
    opacity: [
        [0.7, 0],
        [1.1, 1],
        [1.2, 0.4],
    ],
    scale: [
        [0.7, 0.5],
        [1.2, 0.7],
    ],
    position: across([
        [0.7, side * 288],
        [1.2, side * 480],
        [2.2, side * 507],
    ]),
});

const LOGO: Tracks = {
    opacity: [
        [0.35, 0],
        [0.75, 1],
    ],
    scale: [
        [0.35, 3],
        [1.15, 0.9],
        [2.15, 1],
    ],
    position: [
        [0.35, [0, -450]],
        [1.15, [0, HEIGHT]],
    ],
};

/**
 * The animations of the original's FR.WelcomeScreen.mcml, from front to back: the logo comes down
 * from above while the other pictures fly past on both sides. "slide" is the picture's place in the
 * carousel. It ends with what the carousel shows at first, which then takes over.
 */
export const LAUNCH: { slide: number; tracks: Tracks }[] = [
    { slide: 0, tracks: LOGO },
    {
        slide: 3,
        tracks: {
            opacity: [
                [0.1, 0],
                [0.25, 1],
                // On a wide screen it is still there when it stops.
                [1.15, 1],
                [2.15, 0],
            ],
            scale: [
                [0.1, 0.5],
                [1.15, 2],
            ],
            position: across([
                [0.1, 168],
                [1.15, 1250],
            ]),
        },
    },
    {
        slide: 4,
        tracks: {
            opacity: [
                [0.3, 0],
                [1, 1],
                [1.15, 0.8],
                [2.15, 0],
            ],
            scale: [
                [0.3, 0.5],
                [1.15, 1.4],
                [2.15, 1.6],
            ],
            position: across([
                [0.3, -218],
                [1.15, -664],
                [2.15, -772],
            ]),
        },
    },
    {
        slide: 2,
        tracks: {
            opacity: [
                [0.5, 0],
                [1.05, 1],
                [1.2, 0.8],
                [2.15, 0],
            ],
            scale: [
                [0.5, 0.5],
                [1.2, 1.4],
                [2.2, 1.6],
            ],
            position: across([
                [0.5, 188],
                [1.2, 789],
                [2.2, 892],
            ]),
        },
    },
    { slide: 5, tracks: neighbour(-1) },
    { slide: 1, tracks: neighbour(1) },
];

/** When the carousel takes over, in milliseconds. */
export const LAUNCH_TIME = 2300;
