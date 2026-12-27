import { Item, Query } from '../../api/types';
import { Entry } from '../../components/context-menu/menu';
import { go } from '../../lib/router';
import { playAll } from '../../player/actions';
import { PageAction } from './types';

const searchFor = (kind: string): PageAction => ({
    label: 'search',
    icon: 'search',
    run: () => go('search', kind),
});

const continueWatching = (kind: string): PageAction => ({
    label: 'continue watching',
    icon: 'continue',
    run: () => go('continue', kind),
});

/** At most three fit above the tabs. */
export function actionsFor(view: Item, query?: Query): PageAction[] {
    const all = (type: 'Audio' | 'Movie'): PageAction => ({
        label: 'play all',
        icon: 'play',
        run: () => void playAll(view.Id, type, query as Record<string, string>),
    });

    switch (view.CollectionType) {
        case 'music':
            return [all('Audio'), searchFor('music')];
        case 'movies':
            return [all('Movie'), continueWatching('movies'), searchFor('movies')];
        case 'tvshows':
            return [continueWatching('tv'), searchFor('tv')];
        case 'homevideos':
        case 'photos':
            return [searchFor('pictures')];
        default:
            return [searchFor('all')];
    }
}

/** The page's actions as they are written on the context menu. */
export const asEntry = (a: PageAction): Entry => ({
    label: a.label[0].toUpperCase() + a.label.slice(1),
    run: a.run,
});
