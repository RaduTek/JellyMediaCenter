import { getPlaylistItems, setFavorite, setPlayed } from '../../api/library';
import { Item, ItemList } from '../../api/types';
import { Part } from '../../lib/homeLibraries';
import { openItem } from '../../lib/openItem';
import { isMusicPlaylist } from '../../lib/playlists';
import { go } from '../../lib/router';
import { player } from '../../player/Player';
import {
    albumTracks,
    playAll,
    playNextEpisode,
    playVideo,
    resumeSeconds,
} from '../../player/actions';
import { shuffled } from '../../player/shuffled';
import { Entry, openMenu } from './menu';

interface Options {
    /** The library the item was found in. */
    viewId?: string;
    /** Other ways to show the items around it. */
    views?: Entry[];
    /** The page has commands of its own, such as the search, which are not repeated here. */
    hasCommands?: boolean;
    /** Which part of a home library it was found in. */
    part?: Part;
    /** What selecting the item does, where that is not the usual thing. */
    open?: () => void;
}

/** A way to another page, unless that is where we are, be it on one of its tabs. */
function link(label: string, ...to: string[]): Entry[] {
    const address = '#/' + to.join('/');
    const here = location.hash === address || location.hash.startsWith(`${address}/`);

    return here ? [] : [{ label, run: () => go(...to) }];
}

function libraryEntries(item: Item): Entry[] {
    if (/^(Audio|Music)/.test(item.Type)) {
        return link('Search', 'search', 'music');
    }

    if (/^(Series|Season|Episode)$/.test(item.Type)) {
        return [...link('Continue watching', 'continue', 'tv'), ...link('Search', 'search', 'tv')];
    }

    if (item.Type === 'Movie') {
        return [
            ...link('Continue watching', 'continue', 'movies'),
            ...link('Search', 'search', 'movies'),
        ];
    }

    if (item.Type === 'Video') {
        return link('Search', 'search', 'videos');
    }

    return link('Search', 'search', /^Photo/.test(item.Type) ? 'pictures' : 'all');
}

function itemEntries(item: Item, o: Options): Entry[] {
    const { IsFavorite, Played } = item.UserData ?? {};
    const saved = (work: Promise<unknown>) => work.then(() => player.changed());

    const favorite: Entry = {
        label: IsFavorite ? 'Remove from favorites' : 'Add to favorites',
        run: () => saved(setFavorite(item.Id, !IsFavorite)),
    };

    const watched: Entry = {
        label: Played ? 'Mark as unwatched' : 'Mark as watched',
        run: () => saved(setPlayed(item.Id, !Played)),
    };

    const show = (label: string): Entry => ({ label, run: () => openItem(item, o.viewId, o.part) });

    /** Ways to add music to what is playing. */
    const queue = (songs: () => Promise<Item[]>): Entry[] => {
        const next: Entry = {
            label: 'Play next',
            run: async () => player.enqueue(await songs(), true),
        };

        const last: Entry = {
            label: 'Add to now playing',
            run: async () => player.enqueue(await songs()),
        };

        return player.state.item?.MediaType === 'Audio' ? [next, last] : [last];
    };

    /** For an album or a playlist. */
    const collection = (kind: string, load: (id: string) => Promise<ItemList>): Entry[] => {
        const tracks = async () => {
            const list = await load(item.Id);

            return list.Items;
        };

        return [
            { label: `Play ${kind}`, run: async () => player.play(await tracks()) },
            { label: `Shuffle ${kind}`, run: async () => player.play(shuffled(await tracks())) },
            ...queue(tracks),
            show('View details'),
            favorite,
        ];
    };

    if (isMusicPlaylist(item)) {
        return collection('playlist', getPlaylistItems);
    }

    switch (item.Type) {
        case 'MusicAlbum':
            return collection('album', albumTracks);
        case 'Audio':
            return [
                { label: 'Play song', run: o.open ?? (() => player.play([item])) },
                ...queue(async () => [item]),
                ...(item.AlbumId ? link('View album', 'album', item.AlbumId) : []),
                favorite,
            ];
        case 'MusicArtist':
            return [
                {
                    label: 'Play all',
                    run: () => playAll(o.viewId, 'Audio', { albumArtistIds: item.Id }),
                },
                show('View albums'),
                favorite,
            ];
        case 'MusicGenre':
            return [
                { label: 'Play all', run: () => playAll(o.viewId, 'Audio', { genreIds: item.Id }) },
                show('View albums'),
            ];
        case 'MusicYear':
            return [
                { label: 'Play all', run: () => playAll(o.viewId, 'Audio', { years: item.Id }) },
                show('View albums'),
            ];
        case 'Series':
            return [
                { label: 'Play next episode', run: () => playNextEpisode(item.Id) },
                show('View episodes'),
                watched,
                favorite,
            ];
        case 'Movie':
        case 'Episode':
        case 'Video':
        case 'MusicVideo': {
            const started = resumeSeconds(item) > 0;
            const resume: Entry = { label: 'Resume', run: () => playVideo(item) };

            const play: Entry = {
                label: started ? 'Play from beginning' : 'Play',
                run: () => playVideo(item, true),
            };

            return [
                ...(started ? [resume, play] : [play]),
                show('View details'),
                ...(item.SeriesId ? link('View series', 'series', item.SeriesId) : []),
                watched,
                favorite,
            ];
        }
        case 'Photo':
            return [show('View picture'), favorite];
        default:
            return [show('Open')];
    }
}

/** Goes on whatever stands for an item: onContextMenu={menuFor(item)}. */
export const menuFor =
    (item: Item, o: Options = {}) =>
    (e: React.MouseEvent<HTMLElement>) => {
        const views = o.views ?? [];
        const commands = o.hasCommands ? [] : libraryEntries(item);
        const settings = link('Settings', 'settings');

        openMenu(e.currentTarget, [itemEntries(item, o), [...views, ...commands, ...settings]]);
    };
