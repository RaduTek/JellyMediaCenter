import { useMemo } from 'react';
import { getViews } from '../api/library';
import { Item } from '../api/types';
import { findParts, Part, PARTS } from './homeLibraries';
import { getChosenTypes, LibraryType, useChosenTypes } from './libraryTypes';
import { getPlaylistsBeside } from './playlists';
import { go } from './router';
import { useData } from './useData';

/** A library of the server, after a look at what is in it. */
interface Found extends Item {
    automatic: LibraryType;
    /** Whether it holds pictures, videos or both; only for libraries that are made for them. */
    holds: Part[];
}

export interface Library extends Found {
    /** The chosen type, or else the automatic one. */
    type: LibraryType;
    /** As which of the two it is offered. */
    parts: Part[];
}

async function look(view: Item): Promise<Found | null> {
    const as = (automatic: LibraryType, holds: Part[] = []) => ({ ...view, automatic, holds });

    switch (view.CollectionType) {
        case 'movies':
            return as('movies');
        case 'tvshows':
            return as('tv');
        case 'music':
            return as('music');
        case 'musicvideos':
            return as('musicvideos');
        case 'homevideos':
        case 'photos': {
            const holds = await findParts(view.Id);

            return as(holds.length === 1 ? holds[0] : 'home', holds);
        }
        case 'playlists': {
            const list = await getPlaylistsBeside().catch(() => null);

            // Those with music are in the music library. Nothing may be left.
            return list?.Items.length === 0 ? null : as('extras');
        }
        case 'livetv':
            // There is no place for it yet.
            return null;
        default:
            return as('extras');
    }
}

async function findLibraries() {
    const views = await getViews();
    const found = await Promise.all(views.Items.map(look));

    return found.filter((library) => library !== null);
}

function partsOf(found: Found, chosen?: LibraryType): Part[] {
    const type = chosen ?? found.automatic;

    if (type === 'pictures' || type === 'videos') {
        return [type];
    }

    return chosen === 'home' ? PARTS : found.holds;
}

function withType(found: Found, chosen?: LibraryType): Library {
    const type = chosen ?? found.automatic;
    const home = ['pictures', 'videos', 'home'].includes(type);

    return { ...found, type, parts: home ? partsOf(found, chosen) : [] };
}

export async function getLibraries() {
    const found = await findLibraries();
    const chosen = getChosenTypes();

    return found.map((library) => withType(library, chosen[library.Id]));
}

/** The libraries of the user, with the types chosen in the settings. */
export function useLibraries() {
    const { data: found, error } = useData('libraries', findLibraries);
    const chosen = useChosenTypes();

    const libraries = useMemo(
        () => found?.map((library) => withType(library, chosen[library.Id])),
        [found, chosen],
    );

    return { libraries, error };
}

/** Opens a library, or only one part of it if it is offered as both. */
export function openLibrary(library: Library, part?: Part) {
    const mixed = library.parts.length === 2;

    go(mixed && part ? part : 'library', library.Id);
}
