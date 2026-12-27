import { easeIn, sCurve, Stop, Tracks } from '../lib/keyframes';

/**
 * The launch animation of Windows Media Center, copied from the markup in its
 * Microsoft.MediaCenter.Shell.dll. Times are in seconds, lengths in pixels of its layout, which is
 * 1366 x 768. The logo itself is our own, drawn to the same measures by tools/build-logo.sh.
 */
export interface Layer {
    art: string;
    size: [width: number, height: number];
    /** Of its middle, or of its top left corner with "corner", from the middle of the screen. */
    at: [x: number, y: number];
    corner?: boolean;
    /** What it turns and grows around, from its top left corner; its middle if left out. */
    around?: [x: number, y: number];
    tracks: Tracks;
}

/** The logo sits a little above the middle. */
const LOGO: [number, number] = [0, -30];
const BALL: [number, number] = [330, 330];

const rush = easeIn(2, 0.8);

const nameScale: Stop<number>[] = [
    [0, 3, rush],
    [1, 1],
    [2.2, 0.85],
    [2.7, 0.75],
];

const namePosition: Stop<[number, number]>[] = [
    [0, [50, 600], rush],
    [1, [0, 200]],
    [2.2, [0, 170]],
    [2.7, [0, 150]],
];

const ballScale: Stop<number>[] = [
    [0, 3, rush],
    [1, 1],
    [2.2, 0.85],
    [2.6, 0.75],
];

/** Light shafts swing around their lower end. */
const shafts: Layer[] = [
    {
        art: 'shaft.b2',
        size: [159, 663],
        at: [0, 0],
        around: [39, 629],
        tracks: {
            position: [
                [0, [-195, -171]],
                [2, [-266, 82]],
                [3, [-287, 137]],
            ],
            rotate: [
                [0, -15],
                [2, -30],
                [3, -35],
            ],
            scale: [
                [0, 1.25],
                [1.5, 1.4],
                [3, 1.5],
            ],
            opacity: [
                [0.7, 0],
                [0.9, 0.75],
                [2.1, 0.25],
                [3, 0],
            ],
        },
    },
    {
        art: 'shaft.b2',
        size: [159, 663],
        at: [0, 0],
        around: [42, 583],
        tracks: {
            position: [
                [0, [-100, 159]],
                [2.5, [-175, -103]],
                [3, [-175, -79]],
            ],
            rotate: [
                [0, -12],
                [2, -20],
                [3, -30],
            ],
            scale: [
                [0, 1],
                [1.5, 1.25],
                [3, 1.5],
            ],
            opacity: [
                [0.7, 0],
                [0.9, 0.15],
                [2.1, 0.15],
                [3, 0],
            ],
        },
    },
    {
        art: 'shaft.b1',
        size: [88, 515],
        at: [0, 0],
        around: [12, 483],
        tracks: {
            position: [
                [0, [-218, 42]],
                [2.5, [-180, 189]],
                [3, [-127, 232]],
            ],
            rotate: [
                [0, -15],
                [2, -27],
                [3, -35],
            ],
            scale: [
                [0, 1.5],
                [1.5, 1.25],
                [3, 1.25],
            ],
            opacity: [
                [0.7, 0],
                [0.9, 0.35],
                [2.1, 0.23],
                [3, 0],
            ],
        },
    },
    {
        art: 'shaft.b1',
        size: [88, 515],
        at: [0, 0],
        around: [12, 483],
        tracks: {
            position: [
                [0, [116, -152]],
                [2.5, [290, -174]],
                [3, [300, -198]],
            ],
            rotate: [
                [0, 3],
                [2, 11],
                [3, 23],
            ],
            scale: [
                [0, 1],
                [1.5, [1, 1.4]],
                [3, [1, 1.5]],
            ],
            opacity: [
                [0.7, 0],
                [0.9, 0.43],
                [2.1, 0.33],
                [3, 0],
            ],
        },
    },
    {
        art: 'shaft.b1',
        size: [88, 515],
        at: [0, 0],
        around: [12, 483],
        tracks: {
            position: [
                [0, [136, -192]],
                [2.5, [345, -168]],
                [3, [374, -100]],
            ],
            rotate: [
                [0, 3],
                [2, 17],
                [3, 28],
            ],
            scale: [
                [0, 1],
                [1.5, 1.25],
                [3, 1.5],
            ],
            opacity: [
                [0.7, 0],
                [0.9, 0.65],
                [2.1, 0.43],
                [3, 0],
            ],
        },
    },
    {
        art: 'shaft.a2',
        size: [87, 662],
        at: [0, 0],
        around: [71, 649],
        tracks: {
            position: [
                [0, [175, 131]],
                [2, [299, 63]],
                [3, [325, 0]],
            ],
            rotate: [
                [0, 10],
                [2, 25],
                [3, 35],
            ],
            scale: [
                [0, 1.5],
                [1.5, 1.25],
                [3, 1],
            ],
            opacity: [
                [0.7, 0],
                [0.9, 0.25],
                [2.1, 0.11],
                [2.7, 0],
            ],
        },
    },
    {
        art: 'shaft.a2',
        size: [87, 662],
        at: [0, 0],
        around: [71, 649],
        tracks: {
            position: [
                [0, [127, -157]],
                [2, [360, -105]],
                [3, [360, 23]],
            ],
            rotate: [
                [0, 15],
                [2, 23],
                [3, 30],
            ],
            scale: [
                [0, 1.5],
                [1.5, 1.25],
                [3, 1],
            ],
            opacity: [
                [0.7, 0],
                [0.9, 0.35],
                [2.1, 0.2],
                [3, 0],
            ],
        },
    },
    {
        art: 'shaft.a1',
        size: [66, 740],
        at: [0, 0],
        around: [12, 483],
        tracks: {
            position: [
                [0, [234, 110]],
                [2.5, [527, 186]],
                [3, [550, 190]],
            ],
            rotate: [
                [0, 15],
                [2, 30],
                [3, 45],
            ],
            scale: [
                [0, 1.5],
                [1.5, 1.25],
                [3, 1],
            ],
            opacity: [
                [0.7, 0],
                [0.8, 0.35],
                [2.1, 0.2],
                [2.8, 0],
            ],
        },
    },
    {
        art: 'shaft.lite',
        size: [397, 638],
        at: [0, 0],
        around: [11, 583],
        tracks: {
            position: [
                [0, [-378, 19]],
                [2.5, [-403, 22]],
                [3, [-450, 30]],
            ],
            rotate: [
                [0, 15],
                [2.333, 0],
                [3, -15],
            ],
            opacity: [
                [0.7, 0],
                [1, 0.2],
                [2.167, 0.2],
                [2.4, 0],
            ],
        },
    },
    {
        art: 'shaft.good',
        size: [200, 489],
        at: [0, 0],
        around: [0, 484],
        tracks: {
            position: [
                [0, [164, 152]],
                [2.5, [264, 152]],
                [3, [268, 135]],
            ],
            rotate: [
                [0, -5],
                [2.333, -5],
                [3, 0],
            ],
            opacity: [
                [0.7, 0],
                [1.5, 0.25],
                [2.167, 0],
            ],
        },
    },
];

/** From back to front. */
export const LAYERS: Layer[] = [
    ...shafts,
    {
        art: 'ball',
        size: BALL,
        at: LOGO,
        tracks: {
            scale: ballScale,
            opacity: [
                [0, 0],
                [0.8, 0.6],
                [1, 1],
                [2, 1],
                [2.7, 0],
            ],
        },
    },
    {
        // A ring of colours, as in a lens. It turns around its corner, which carries it along.
        art: 'flare',
        size: [365, 354],
        at: [-133, -19],
        corner: true,
        around: [0, 0],
        tracks: {
            scale: [
                [0, 1.2],
                [2.05, 1.2],
                [2.5, 1.75],
            ],
            rotate: [
                [0, -245],
                [1, -245],
                [2, -220],
            ],
            opacity: [
                [1, 0],
                [1.5, 0.55],
                [2, 0],
            ],
        },
    },
    {
        // The light on the rim, between the back and the front of the glass, and its glint.
        art: 'shine',
        size: BALL,
        at: LOGO,
        tracks: {
            scale: ballScale,
            rotate: [
                [1, 0],
                [1.1, 10],
                [1.3, 30],
                [2, 65],
            ],
            opacity: [
                [0, 0],
                [1.2, 0.6],
                [1.7, 1],
                [2, 1],
                [2.7, 0],
            ],
        },
    },
    {
        art: 'glint',
        size: BALL,
        at: LOGO,
        tracks: {
            scale: [
                [0, 3, rush],
                [1, 1],
                [2.2, 0.85],
                [2.3, 0.85],
                [2.6, 0.75],
            ],
            rotate: [
                [1, 0],
                [1.1, 30],
                [1.3, 50],
                [2, 85],
            ],
            opacity: [
                [1, 0],
                [1.5, 0.8],
                [2, 1, sCurve()],
                [2.3, 0.5],
                [2.4, 0],
            ],
        },
    },
    {
        art: 'front',
        size: BALL,
        at: LOGO,
        tracks: {
            scale: ballScale,
            opacity: [
                [0, 0],
                [1.2, 0.6],
                [1.7, 1],
                [2.55, 1],
                [2.7, 0],
            ],
        },
    },
    {
        art: 'glow',
        size: [470, 470],
        at: LOGO,
        tracks: {
            scale: ballScale,
            opacity: [
                [0, 0],
                [0.3, 0.5],
                [0.5, 0.25],
                [0.7, 0],
            ],
        },
    },
    {
        // The jellyfish and the name blurred by their speed.
        art: 'emblem.rush',
        size: [430, 430],
        at: LOGO,
        tracks: {
            scale: ballScale,
            opacity: [
                [0, 1],
                [0.25, 0.7],
                [0.5, 0.35],
                [0.75, 0],
            ],
        },
    },
    {
        art: 'name.rush',
        size: [1100, 220],
        at: LOGO,
        tracks: {
            scale: nameScale,
            position: namePosition,
            opacity: [
                [0, 0],
                [0.5, 0.5, sCurve()],
                [0.6, 0.4],
                [0.7, 0.2, sCurve()],
                [0.8, 0],
            ],
        },
    },
    {
        art: 'name',
        size: [494, 96],
        at: LOGO,
        tracks: {
            scale: nameScale,
            position: namePosition,
            opacity: [
                [0.133, 0, sCurve()],
                [0.833, 0.75],
                [1.5, 1, sCurve()],
                [2, 1],
                [2.7, 0],
            ],
        },
    },
];
