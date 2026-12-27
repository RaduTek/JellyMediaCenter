import { primaryImage } from '../../api/images';
import { Item } from '../../api/types';
import { VideoCopy } from '../../components/video-host/VideoCopy';
import { HelpLarge, PowerLarge, SettingsLarge, StartIcon } from '../../icons';
import { askToSignOut } from '../../lib/askToSignOut';
import { toggleFullscreen } from '../../lib/fullscreen';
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

type Kind = 'extras' | 'pictures' | 'music' | 'movies' | 'tv';

function kindOf(v: Item): Kind | null {
    switch (v.CollectionType) {
        case 'movies':
            return 'movies';
        case 'tvshows':
            return 'tv';
        case 'music':
        case 'musicvideos':
            return 'music';
        case 'homevideos':
        case 'photos':
            return 'pictures';
        case 'livetv':
            return null;
        default:
            return 'extras';
    }
}

/** The menu offers things to do per kind of media, in the original's order. */
export function buildRows(views: Item[], playing: Item | null): Row[] {
    const of = (k: Kind) => views.filter((v) => kindOf(v) === k);

    const libraries = (k: Kind, label: string, small: StartIcon, picture: string): Action[] =>
        of(k).map((v, _i, all) => ({
            id: v.Id,
            label: all.length === 1 && k !== 'extras' ? label : v.Name,
            small,
            art: art(picture),
            run: () => go('library', v.Id),
        }));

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

    add('extras', 'Extras', libraries('extras', '', 'extras', 'extras'));

    add(
        'pictures',
        'Pictures + Videos',
        libraries('pictures', 'picture library', 'pictures', 'pictures'),
    );

    const music = of('music')[0];

    if (music) {
        add('music', 'Music', [
            ...libraries('music', 'music library', 'music', 'music'),
            {
                id: 'music.favs',
                label: 'play favourites',
                small: 'star',
                art: art('music.playfavs'),
                run: () => void playFavorites(music.Id),
            },
            search('music'),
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
        add('tv', 'TV', [
            ...libraries('tv', 'tv library', 'tv', 'recordedtv'),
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
                label: 'sign out',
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
