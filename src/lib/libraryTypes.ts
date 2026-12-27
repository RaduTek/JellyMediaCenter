import { useSyncExternalStore } from 'react';

/** What a library is taken for: it decides on its place, name and picture in the app. */
export type LibraryType =
    'movies' | 'tv' | 'music' | 'musicvideos' | 'pictures' | 'videos' | 'home' | 'extras';

/** In the order they are offered. */
export const TYPE_NAMES: Record<LibraryType, string> = {
    movies: 'Movies',
    tv: 'Shows',
    music: 'Music',
    musicvideos: 'Music videos',
    pictures: 'Pictures',
    videos: 'Videos',
    home: 'Pictures and videos',
    extras: 'Extras',
};

/** By the id of the library; the others are recognized automatically. */
type Chosen = Record<string, LibraryType | undefined>;

const KEY = 'jmc.libraryTypes';
const listeners = new Set<() => void>();
let chosen: Chosen = JSON.parse(localStorage.getItem(KEY) ?? '{}');

/** In this browser only. Without a type it is recognized automatically again. */
export function chooseType(id: string, type?: LibraryType) {
    chosen = { ...chosen, [id]: type };
    localStorage.setItem(KEY, JSON.stringify(chosen));
    listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
    listeners.add(listener);

    return () => void listeners.delete(listener);
}

export const getChosenTypes = () => chosen;

export const useChosenTypes = () => useSyncExternalStore(subscribe, getChosenTypes);
