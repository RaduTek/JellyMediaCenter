import { Query } from '../../api/types';
import { Entry } from '../../components/context-menu/menu';
import { Part } from '../../lib/homeLibraries';
import { go } from '../../lib/router';
import { playAll, playNextEpisode } from '../../player/actions';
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
export function actionsFor(
    viewId: string,
    contents?: string,
    query?: Query,
    part?: Part,
): PageAction[] {
    const all = (run: () => Promise<void>): PageAction => ({
        label: 'play all',
        icon: 'play',
        run: () => void run(),
    });

    const filter = query as Record<string, string>;
    const songs = () => playAll(viewId, 'Audio', filter);
    const movies = () => playAll(viewId, 'Movie', filter);

    switch (contents) {
        case 'music':
            return [all(songs), searchFor('music')];
        case 'movies':
            return [all(movies), continueWatching('movies'), searchFor('movies')];
        case 'tvshows':
            return [continueWatching('tv'), searchFor('tv')];
        case 'homevideos':
        case 'photos':
            return [searchFor(part ?? 'all')];
        default:
            return [searchFor('all')];
    }
}

export const seriesActions = (seriesId: string): PageAction[] => [
    { label: 'play next episode', icon: 'play', run: () => void playNextEpisode(seriesId) },
    ...actionsFor(seriesId, 'tvshows'),
];

/** The page's actions as they are written on the context menu. */
export const asEntry = (a: PageAction): Entry => ({
    label: a.label[0].toUpperCase() + a.label.slice(1),
    run: a.run,
});
