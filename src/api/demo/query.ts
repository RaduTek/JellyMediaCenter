import { Query } from '../types';
import { DemoItem } from './types';
import { userDataOf } from './userData';

const sortName = (item: DemoItem) => item.Name.toLowerCase().replace(/^(the|an?) /, '');

type Key = (item: DemoItem) => string | number;

/** What Jellyfin's "sortBy" can ask for, as far as this app does. */
const KEYS: Record<string, Key> = {
    IsFolder: (item) => (item.IsFolder ? 0 : 1),
    SortName: sortName,
    DateCreated: (item) => item.DateCreated ?? '',
    ProductionYear: (item) => item.ProductionYear ?? 0,
    Album: (item) => item.Album ?? '',
    ParentIndexNumber: (item) => item.ParentIndexNumber ?? 0,
    IndexNumber: (item) => item.IndexNumber ?? 0,
};

function compare(a: string | number, b: string | number) {
    if (typeof a === 'string' && typeof b === 'string') {
        return a.localeCompare(b, undefined, { numeric: true });
    }

    return Number(a) - Number(b);
}

function shuffled(items: DemoItem[]) {
    const places = new Map(items.map((item) => [item, Math.random()]));

    return items.toSorted((a, b) => places.get(a)! - places.get(b)!);
}

export function sorted(items: DemoItem[], sortBy = '', sortOrder = '') {
    if (sortBy === 'Random') {
        return shuffled(items);
    }

    const keys = sortBy.split(',').flatMap((name) => KEYS[name] ?? []);
    const direction = sortOrder === 'Descending' ? -1 : 1;

    return items.toSorted((a, b) => {
        for (const key of keys) {
            const order = compare(key(a), key(b));

            if (order) {
                return order * direction;
            }
        }

        return 0;
    });
}

/** Whether an item is in a folder, or in one of the folders inside of it. */
function isInside(item: DemoItem, folderId: string, byId: Map<string, DemoItem>) {
    let parent = item.ParentId;

    while (parent) {
        if (parent === folderId) {
            return true;
        }

        parent = byId.get(parent)?.ParentId;
    }

    return false;
}

/** The words may be anywhere in the name, with or without their accents. */
function plain(text: string) {
    return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

/** The answer to "/Items". */
export function find(byId: Map<string, DemoItem>, query: Query) {
    const text = (name: string) => (query[name] === undefined ? undefined : String(query[name]));

    const parentId = text('parentId');
    const types = text('includeItemTypes')?.split(',');
    const genre = text('genreIds');
    const artist = text('albumArtistIds');
    const years = text('years')?.split(',');
    const term = text('searchTerm');
    const { recursive, isPlayed, isFavorite } = query;
    const tests: ((item: DemoItem) => boolean)[] = [];

    if (parentId && recursive) {
        tests.push((item) => isInside(item, parentId, byId));
    } else if (parentId) {
        tests.push((item) => item.ParentId === parentId);
    }

    if (types) {
        tests.push((item) => types.includes(item.Type));
    }

    if (genre) {
        tests.push((item) => !!item.GenreIds?.includes(genre));
    }

    if (years) {
        tests.push((item) => years.includes(String(item.ProductionYear)));
    }

    if (artist) {
        tests.push((item) => !!item.ArtistIds?.includes(artist));
    }

    if (term) {
        const wanted = plain(term);
        tests.push((item) => plain(item.Name).includes(wanted));
    }

    if (isPlayed !== undefined) {
        tests.push((item) => userDataOf(item).Played === isPlayed);
    }

    if (isFavorite !== undefined) {
        tests.push((item) => userDataOf(item).IsFavorite === isFavorite);
    }

    if (query.imageTypes) {
        tests.push((item) => !!item.ImageTags?.Primary);
    }

    const found = [...byId.values()].filter((item) => tests.every((test) => test(item)));

    return sorted(found, text('sortBy'), text('sortOrder'));
}
