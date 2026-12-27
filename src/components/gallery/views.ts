import { useSyncExternalStore } from 'react';
import { Item } from '../../api/types';
import { Entry } from '../context-menu/menu';
import { Shape, shapeOf } from './shapes';

interface View {
    label: string;
    shape: Shape;
}

/** Other ways to show the items that usually have a shape. The menu of an item offers them. */
const VIEWS: Partial<Record<Shape, View[]>> = {
    poster: [
        { label: 'View large', shape: 'large' },
        { label: 'View normal', shape: 'poster' },
    ],
};

/** By the type of the items, so that all movies look the same, wherever they are listed. */
type Chosen = Record<string, Shape | undefined>;

const KEY = 'jmc.views';
const listeners = new Set<() => void>();
let chosen: Chosen = JSON.parse(localStorage.getItem(KEY) ?? '{}');

/** In this browser only. */
function choose(type: string, shape: Shape) {
    chosen = { ...chosen, [type]: shape };
    localStorage.setItem(KEY, JSON.stringify(chosen));
    listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
    listeners.add(listener);

    return () => void listeners.delete(listener);
}

const getChosen = () => chosen;

/** The shape to show items in, and the entries of the menu that change it to another one. */
export function useView(items: Item[]): { shape: Shape; entries: Entry[] } {
    const all = useSyncExternalStore(subscribe, getChosen);
    const type = items[0]?.Type ?? '';
    const usual = shapeOf(items);
    const views = VIEWS[usual] ?? [];
    const shape = views.find((v) => v.shape === all[type])?.shape ?? usual;
    const others = views.filter((v) => v.shape !== shape);
    const entries = others.map((v) => ({ label: v.label, run: () => choose(type, v.shape) }));

    return { shape, entries };
}
