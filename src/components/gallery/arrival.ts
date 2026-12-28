import { log, playTracks, Tracks } from '../../lib/keyframes';
import { Shape } from './shapes';

export type Arrival = 'enter' | 'return';

/**
 * How gallery tiles, counter and metadata enter or return, after BrowseAnimations.mcml and
 * BrowseGalleryItem.mcml. The leaving-page wait of the original is omitted because views are
 * replaced directly.
 */
const ENTER_TILE: Tracks = {
    scale: [
        [0, 0.3, log()],
        [0.467, 1],
    ],
    opacity: [
        [0, 0],
        [0.4, 1],
    ],
};

const RETURN_TILE: Tracks = {
    scale: [
        [0, 1.2, log()],
        [0.2, 1],
    ],
    opacity: [
        [0, 0],
        [0.2, 1],
    ],
};

const RETURN_SELECTED: Tracks = {
    scale: [
        [0, 1.5, log()],
        [0.2, 1],
    ],
    opacity: [
        [0, 0, log()],
        [0.2, 1],
    ],
};

/** Wide text and list rows use a tighter fall so they do not overshoot sideways. */
const RETURN_SELECTED_WIDE: Tracks = {
    scale: [
        [0, 1.25, log()],
        [0.2, 1],
    ],
    opacity: [
        [0, 0, log()],
        [0.2, 1],
    ],
};

const ENTER_COUNT: Tracks = {
    opacity: [
        [0.167, 0],
        [0.367, 1],
    ],
};

const RETURN_COUNT: Tracks = {
    opacity: [
        [0.133, 0],
        [0.333, 1],
    ],
};

const ENTER_INFO: Tracks = {
    opacity: [
        [0.45, 0],
        [0.65, 1],
    ],
};

const RETURN_INFO: Tracks = {
    opacity: [
        [0.15, 0],
        [0.3, 1],
    ],
};

/** Widescreen RippleDelay per item in seconds, from BrowseGalleryItem.mcml. */
const RIPPLE: Record<Shape, number> = {
    square: 0.007,
    poster: 0.0105,
    large: 0.028,
    video: 0.0105,
    year: 0.007,
    text: 0.018,
    named: 0.018,
    episode: 0.018,
};

const isWide = (shape: Shape) => shape === 'text' || shape === 'named' || shape === 'episode';

/** Cascades from the top-left corner (base, 0) outward to both sides of the screen. */
function enterDelay(col: number, row: number, base: number, rows: number, shape: Shape) {
    return (Math.abs(col - base) * rows + row) * RIPPLE[shape];
}

/**
 * Random falling delay per visible tile, after BrowseGalleryItem.mcml:
 * offset * RippleDelay + |(offset % rows) + rand(-7..7)| * 0.02.
 */
function returnDelay(
    col: number,
    row: number,
    selCol: number,
    selRow: number,
    rows: number,
    shape: Shape,
) {
    const offset = Math.abs((col - selCol) * rows + (row - selRow));
    const spread = Math.floor(Math.random() * 15) - 7;
    const jitter = Math.abs((offset % rows) + spread) * 0.02;

    return offset * RIPPLE[shape] + jitter;
}

function returnTrack(selected: boolean, shape: Shape): Tracks {
    if (!selected) {
        return RETURN_TILE;
    }

    return isWide(shape) ? RETURN_SELECTED_WIDE : RETURN_SELECTED;
}

export interface GalleryArrivalOptions {
    mode: Arrival;
    track: HTMLElement;
    base: number;
    sel: { c: number; r: number };
    rows: number;
    shape: Shape;
    count: HTMLElement | null;
    info: HTMLElement | null;
    /** The selection frame, where it is not a part of the selected cover. */
    selector?: HTMLElement | null;
    onSettled?: () => void;
}

export interface GalleryArrivalHandle {
    finish: () => void;
    cancel: () => void;
}

export function animateGalleryArrival(options: GalleryArrivalOptions): GalleryArrivalHandle {
    const { mode, track, base, sel, rows, shape, count, info, selector, onSettled } = options;
    const animations: Animation[] = [];
    let selectedAnimation: Animation | undefined;

    for (const child of [...track.children]) {
        const el = child as HTMLElement;
        const col = Number(el.dataset.col);
        const row = Number(el.dataset.row);

        if (Number.isNaN(col) || Number.isNaN(row)) {
            continue;
        }

        const selected = col === sel.c && row === sel.r;
        const tracks = mode === 'enter' ? ENTER_TILE : returnTrack(selected, shape);

        const delay =
            mode === 'enter'
                ? enterDelay(col, row, base, rows, shape)
                : returnDelay(col, row, sel.c, sel.r, rows, shape);

        const animation = playTracks(el, tracks, delay, 'backwards');
        animations.push(animation);

        if (mode === 'enter' && selected) {
            selectedAnimation = animation;
        }

        // Falls together with the cover inside it. On entering it only shows up afterwards.
        if (mode === 'return' && selected && selector) {
            animations.push(playTracks(selector, tracks, delay, 'backwards'));
        }
    }

    if (count) {
        const tracks = mode === 'enter' ? ENTER_COUNT : RETURN_COUNT;
        animations.push(playTracks(count, tracks, 0, 'backwards'));
    }

    if (info) {
        const tracks = mode === 'enter' ? ENTER_INFO : RETURN_INFO;
        animations.push(playTracks(info, tracks, 0, 'backwards'));
    }

    if (mode === 'enter' && onSettled) {
        if (selectedAnimation) {
            selectedAnimation.onfinish = () => onSettled();
        } else {
            onSettled();
        }
    }

    return {
        finish: () => animations.forEach((a) => a.finish()),
        cancel: () => animations.forEach((a) => a.cancel()),
    };
}
