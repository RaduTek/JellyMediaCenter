import { Item } from '../../api/types';

export type Shape = 'poster' | 'large' | 'square' | 'wide' | 'text' | 'named' | 'episode';

/** Every shape fills the same height, except for "large", which takes three quarters of it. */
interface Layout {
    rows: number;
    w: number;
    h: number;
    /** How much the selected cover grows. */
    pop: number;
    /** How far edge rows move inwards when selected. */
    lean: number;
    /** The selection moves freely across this many columns before the wall moves along. */
    free: number;
    /** How much of it stands to the left of where its column begins. */
    hang?: number;
}

/**
 * Of the names, two columns and a part of the third fit on a 16:9 screen. The named ones have a
 * small picture in front of every name. Those of episodes are wide, with a number to the left of
 * where the column begins.
 */
export const SHAPES: Record<Shape, Layout> = {
    square: { rows: 3, w: 122, h: 122, pop: 1.27, lean: 10, free: 3 },
    poster: { rows: 2, w: 122, h: 183.9, pop: 1.2, lean: 12, free: 3 },
    large: { rows: 1, w: 184, h: 277.2, pop: 1.12, lean: 8, free: 3 },
    wide: { rows: 3, w: 217, h: 122, pop: 1.2, lean: 8, free: 3 },
    text: { rows: 4, w: 458, h: 90.6, pop: 1.12, lean: 0, free: 1 },
    named: { rows: 4, w: 458, h: 90.6, pop: 1.15, lean: 6, free: 1 },
    episode: { rows: 4, w: 520, h: 90.6, pop: 1.15, lean: 6, free: 1, hang: 72 },
};

export function shapeOf(items: Item[]): Shape {
    const t = items[0]?.Type ?? '';

    if (t === 'Genre' || t === 'MusicGenre') {
        return 'text';
    }

    if (t === 'MusicArtist' || t === 'Playlist') {
        return 'named';
    }

    if (/^(Music|Audio|Photo|Folder|CollectionFolder)/.test(t)) {
        return 'square';
    }

    if (/^(Episode|Video)/.test(t)) {
        return 'wide';
    }

    return 'poster';
}
