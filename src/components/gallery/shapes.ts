import { Item } from '../../api/types';

export type Shape = 'poster' | 'square' | 'wide' | 'text';

/**
 * Every shape fills the same height; "pop" is how much the selected cover grows, "lean" how far
 * edge rows move inwards.
 */
export const SHAPES: Record<
    Shape,
    { rows: number; w: number; h: number; pop: number; lean: number }
> = {
    square: { rows: 3, w: 122, h: 122, pop: 1.27, lean: 10 },
    poster: { rows: 2, w: 122, h: 183.9, pop: 1.2, lean: 12 },
    wide: { rows: 3, w: 217, h: 122, pop: 1.2, lean: 8 },
    text: { rows: 7, w: 246, h: 51.2, pop: 1.1, lean: 0 },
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
