import { Item } from '../../api/types';

export type Shape = 'poster' | 'large' | 'square' | 'video' | 'text' | 'year' | 'named' | 'episode';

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
 * Videos are cut to 4:3, as in the original (3RowGalleryItem4x3).
 *
 * Of the names, two columns and a part of the third fit on a 16:9 screen. Years are names that need
 * far less width. The named ones have a small picture in front of every name. Those of episodes are
 * 4:3 too, with a number to the left of where the column begins.
 */
export const SHAPES: Record<Shape, Layout> = {
    square: { rows: 3, w: 122, h: 122, pop: 1.27, lean: 10, free: 3 },
    poster: { rows: 2, w: 122, h: 183.9, pop: 1.2, lean: 12, free: 3 },
    large: { rows: 1, w: 184, h: 277.2, pop: 1.12, lean: 8, free: 3 },
    video: { rows: 3, w: 163, h: 122, pop: 1.26, lean: 10, free: 3 },
    text: { rows: 4, w: 458, h: 90.6, pop: 1.12, lean: 0, free: 1 },
    year: { rows: 4, w: 163, h: 90.6, pop: 1.12, lean: 0, free: 3 },
    named: { rows: 4, w: 458, h: 90.6, pop: 1.15, lean: 6, free: 1 },
    episode: { rows: 4, w: 480, h: 90.6, pop: 1.15, lean: 6, free: 1, hang: 72 },
};

const LETTERED: Shape[] = ['text', 'year', 'named', 'episode'];

/** Nothing but pictures, without names beside or instead of them. */
export const isGrid = (shape: Shape) => !LETTERED.includes(shape);

export function shapeOf(items: Item[]): Shape {
    const t = items[0]?.Type ?? '';
    const file = items.find((i) => i.Type !== 'Folder' && i.Type !== 'PhotoAlbum');

    // Folders come first, but have no shape of their own.
    if (file?.Type === 'Video' || file?.Type === 'Episode') {
        return 'video';
    }

    if (t === 'Genre' || t === 'MusicGenre') {
        return 'text';
    }

    if (t === 'Year' || t === 'MusicYear') {
        return 'year';
    }

    if (t === 'MusicArtist' || t === 'Playlist') {
        return 'named';
    }

    if (/^(Music|Audio|Photo|Folder|CollectionFolder)/.test(t)) {
        return 'square';
    }

    return 'poster';
}
