import { TICKS } from '../../api/constants';
import { primaryImage } from '../../api/images';
import { getItem, getPlaylistItems } from '../../api/library';
import { Item, ItemList } from '../../api/types';
import { clock } from '../../lib/format';
import { back, baseOf, go, useRoute } from '../../lib/router';
import { useData } from '../../lib/useData';
import { player } from '../../player/Player';
import { albumTracks, playMusic } from '../../player/actions';
import { Line, Lines } from './Lines';
import { SlideDeck } from './SlideDeck';
import { favorite } from './favorite';
import { Showing } from './types';

const NONE: ItemList = { Items: [], TotalRecordCount: 0 };

function headingOf(song: Item): [string, string, string] {
    const from = [song.AlbumArtist, song.Album];

    const details = [
        song.RunTimeTicks && clock(song.RunTimeTicks / TICKS),
        song.ProductionYear,
        song.IndexNumber && `track ${song.IndexNumber}`,
    ];

    return [song.Name, from.filter(Boolean).join('   '), details.filter(Boolean).join('   ')];
}

/** After Slide.Song.Details.mcml: a single slide, with the further actions below. */
export function SongDeck({ id, ...showing }: { id: string } & Showing) {
    const { data: song, error, refresh } = useData(`item.${id}`, () => getItem(id));
    const route = useRoute();
    const [page] = baseOf(route);
    // On the way out the route is already that of another page.
    const playlistId = route[0] === 'song' ? route[2] : undefined;
    const originId = playlistId ?? song?.AlbumId;

    const { data: origin } = useData(`tracks.${originId ?? ''}`, () => {
        if (!originId) {
            return Promise.resolve(NONE);
        }

        return playlistId ? getPlaylistItems(originId) : albumTracks(originId);
    });

    const fromQueue = page === 'queue';

    if (!song) {
        return (
            <SlideDeck
                id={id}
                commands={[]}
                slides={[{ title: 'song details', content: null }]}
                error={error}
                {...showing}
            />
        );
    }

    /**
     * From the song list it goes on from there. Elsewhere the rest of the playlist it was opened
     * from follows, or of its album, as it does from their own lists.
     */
    const play = () => {
        const { queue } = player.state;
        const place = fromQueue ? queue.findIndex((s) => s.Id === id) : -1;

        if (place >= 0) {
            go('playing');
            void player.jump(place);

            return;
        }

        const tracks = origin?.Items ?? [];
        const at = tracks.findIndex((t) => t.Id === id);

        if (at < 0) {
            playMusic([song]);
        } else {
            playMusic(tracks, at);
        }
    };

    const add = () => {
        player.enqueue([song]);
        back();
    };

    const actions: Line[] = [
        { id: 'next', text: 'play next', run: () => player.enqueue([song], true) },
        favorite(song, refresh),
    ];

    return (
        <SlideDeck
            id={id}
            heading={headingOf(song)}
            picture={{ src: primaryImage(song), shape: 'square' }}
            commands={[
                { id: 'add', label: 'add to now playing', icon: 'add', run: add },
                { id: 'play', label: 'play song', icon: 'play', run: play },
            ]}
            slides={[{ title: 'song details', content: <Lines lines={actions} /> }]}
            {...showing}
        />
    );
}
