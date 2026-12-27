import { primaryImage } from '../../api/images';
import { getSession } from '../../api/session';
import { Item } from '../../api/types';
import { VideoCopy } from '../../components/video-host/VideoCopy';
import { HelpLarge, PowerLarge, SettingsLarge, StartIcon } from '../../icons';
import { askToSignOut } from '../../lib/askToSignOut';
import { toggleFullscreen } from '../../lib/fullscreen';
import { Part } from '../../lib/homeLibraries';
import { Library, openLibrary } from '../../lib/libraries';
import { LibraryType } from '../../lib/libraryTypes';
import { go } from '../../lib/router';
import { playFavorites } from '../../player/actions';

export interface Action {
    id: string;
    label: string;
    small?: StartIcon;
    art?: React.ReactNode;
    detail?: string;
    run: () => void;
}

export interface Row {
    id: string;
    title: string;
    actions: Action[];
    /** Action selected when the menu first opens. */
    first?: number;
}

const art = (name: string) => <img src={`./wmc/ql.${name}.webp`} alt="" draggable={false} />;

/** The menu offers things to do per kind of media, in the original's order. */
export function buildRows(views: Library[], playing: Item | null): Row[] {
    const of = (type: LibraryType) => views.filter((v) => v.type === type);

    const named = (v: Library, small: StartIcon, picture: string): Action => ({
        id: v.Id,
        label: v.Name,
        small,
        art: art(picture),
        run: () => openLibrary(v),
    });

    /** Named after their kind, unless there are several of it. */
    const libraries = (
        type: LibraryType,
        label: string,
        small: StartIcon,
        picture: string,
    ): Action[] => {
        const actions = of(type).map((v) => named(v, small, picture));

        return actions.length === 1 ? [{ ...actions[0], label }] : actions;
    };

    /** One that holds both pictures and videos is offered as two. */
    const homes = (part: Part, label: string): Action[] => {
        const holding = views.filter((v) => v.parts.includes(part));

        return holding.map((v) => ({
            id: `${v.Id}.${part}`,
            label: holding.length === 1 ? label : v.Name,
            small: part,
            art: art(part),
            run: () => openLibrary(v, part),
        }));
    };

    const empty = of('home').filter((v) => !v.parts.length);

    const search = (what: 'movies' | 'music' | 'tv'): Action => ({
        id: `search.${what}`,
        label: 'search',
        small: 'search',
        art: art(`search.${what}`),
        run: () => go('search', what),
    });

    const resume = (what: 'movies' | 'tv'): Action => ({
        id: `continue.${what}`,
        label: 'continue watching',
        small: 'disc',
        art: art('playdvd'),
        run: () => go('continue', what),
    });

    const rows: Row[] = [];

    const add = (id: string, title: string, actions: Action[]) => {
        if (actions.length) {
            rows.push({ id, title, actions });
        }
    };

    add(
        'extras',
        'Extras',
        of('extras').map((v) => named(v, 'extras', 'extras')),
    );

    add('pictures', 'Pictures + Videos', [
        ...homes('pictures', 'picture library'),
        ...homes('videos', 'video library'),
        ...empty.map((v) => named(v, 'pictures', 'pictures')),
    ]);

    // Something else may have been given this type, but only these can hold songs.
    const music = of('music').find((v) => !v.CollectionType || v.CollectionType === 'music');
    const musicVideos = of('musicvideos').map((v) => named(v, 'videos', 'videos'));

    if (music) {
        add('music', 'Music', [
            ...libraries('music', 'music library', 'music', 'music'),
            ...musicVideos,
            {
                id: 'music.favs',
                label: 'play favourites',
                small: 'star',
                art: art('music.playfavs'),
                run: () => void playFavorites(music.Id),
            },
            search('music'),
        ]);
    } else {
        add('music', 'Music', [
            ...libraries('music', 'music library', 'music', 'music'),
            ...musicVideos,
        ]);
    }

    if (playing) {
        const audio = playing.MediaType === 'Audio';
        const src = audio ? primaryImage(playing, 300) : undefined;
        const cover = src && <img className="cover-art" src={src} alt="" />;

        rows.push({
            id: 'playing',
            title: 'Now Playing',
            actions: [
                {
                    id: 'playing',
                    label: playing.Name,
                    detail: audio ? playing.AlbumArtist : playing.SeriesName,
                    art: audio ? cover : <VideoCopy />,
                    run: () => go('playing'),
                },
            ],
        });
    }

    const movies = of('movies')[0];

    if (movies) {
        add('movies', 'Movies', [
            ...libraries('movies', 'movie library', 'shelf', 'movies'),
            {
                id: 'movies.new',
                label: 'recently added',
                small: 'movies',
                art: art('movies.guide'),
                run: () => go('library', movies.Id, 'added'),
            },
            resume('movies'),
            search('movies'),
        ]);
    }

    if (of('tv').length) {
        add('tv', 'Shows', [
            ...libraries('tv', 'show library', 'tv', 'recordedtv'),
            resume('tv'),
            search('tv'),
        ]);
    }

    rows.push({
        id: 'tasks',
        title: 'Tasks',
        first: 1,
        actions: [
            {
                id: 'signout',
                label: getSession()?.demo ? 'leave demo' : 'sign out',
                small: 'power',
                art: <PowerLarge />,
                run: askToSignOut,
            },
            {
                id: 'settings',
                label: 'settings',
                small: 'settings',
                art: <SettingsLarge />,
                run: () => go('settings'),
            },
            {
                id: 'mediaonly',
                label: 'full screen',
                small: 'mediaonly',
                art: art('mediaonly'),
                run: toggleFullscreen,
            },
            {
                id: 'help',
                label: 'help',
                small: 'help',
                art: <HelpLarge />,
                run: () => go('help'),
            },
        ],
    });

    return rows;
}
