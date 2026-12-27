import { Item } from '../../api/types';
import { Part } from '../../lib/homeLibraries';
import { Library } from '../../lib/libraries';
import { LibraryType } from '../../lib/libraryTypes';

/**
 * Named after what is in it, like the start menu does; several libraries of a kind go by their own
 * names.
 */
const TITLES: Partial<Record<LibraryType, string>> = {
    music: 'music library',
    movies: 'movie library',
    tv: 'show library',
    pictures: 'picture library',
    videos: 'video library',
};

/** Untyped libraries can hold anything; there the chosen type says what to look for. */
const COLLECTIONS: Partial<Record<LibraryType, string>> = {
    movies: 'movies',
    tv: 'tvshows',
    music: 'music',
};

/** What a library holds, as a "CollectionType" of Jellyfin. */
export const contentsOf = (view: Item, library?: Library) =>
    view.CollectionType ?? (library && COLLECTIONS[library.type]);

export function titleOf(view: Item, all?: Library[], part?: Part) {
    const library = all?.find((other) => other.Id === view.Id);

    if (!all || !library) {
        return view.Name;
    }

    const alike = all.filter((other) =>
        part ? other.parts.includes(part) : other.type === library.type,
    );

    const title = TITLES[part ?? library.type];

    return alike.length === 1 && title ? title : library.Name;
}

/** What the contents of a tab are kept under, and which of them was selected. */
export const tabKey = (page: string, id: string, tab: string, filter = '') =>
    `${page}.${id}.${tab}.${filter}`;
