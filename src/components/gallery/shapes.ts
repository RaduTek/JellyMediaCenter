import { Item } from '../../api/types';

export type Shape = 'poster' | 'square' | 'wide' | 'text';

/** Every shape fills the same height. */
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
}

/** Of the names, two columns and a part of the third fit on a 16:9 screen. */
export const SHAPES: Record<Shape, Layout> = {
    square: { rows: 3, w: 122, h: 122, pop: 1.27, lean: 10, free: 3 },
    poster: { rows: 2, w: 122, h: 183.9, pop: 1.2, lean: 12, free: 3 },
    wide: { rows: 3, w: 217, h: 122, pop: 1.2, lean: 8, free: 3 },
    text: { rows: 4, w: 458, h: 90.6, pop: 1.12, lean: 0, free: 1 },
};

export function shapeOf(items: Item[]): Shape {
    const t = items[0]?.Type ?? '';

    if (t === 'Genre' || t === 'MusicGenre') {
        return 'text';
    }

    if (/^(Music|Audio|Photo|Folder|CollectionFolder|Playlist)/.test(t)) {
        return 'square';
    }

    if (/^(Episode|Video)/.test(t)) {
        return 'wide';
    }

    return 'poster';
}
