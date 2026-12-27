import { TICKS } from '../../api/constants';
import { primaryImage } from '../../api/images';
import { getItem } from '../../api/library';
import { clock, facts } from '../../lib/format';
import { back, go } from '../../lib/router';
import { useData } from '../../lib/useData';
import { player } from '../../player/Player';
import { albumTracks, playMusic } from '../../player/actions';
import { shuffled } from '../../player/shuffled';
import { usePlayer } from '../../player/usePlayer';
import { Line, Lines } from './Lines';
import { SlideDeck } from './SlideDeck';
import { favorite } from './favorite';
import { Showing } from './types';

export function AlbumDeck({ id, ...showing }: { id: string } & Showing) {
    const { data: album, error, refresh } = useData(`item.${id}`, () => getItem(id));
    const { data } = useData(`tracks.${id}`, () => albumTracks(id));
    const { item: playing } = usePlayer();
    const tracks = data?.Items ?? [];

    const lines = tracks.map((t, i) => ({
        id: t.Id,
        text: t.Name,
        end: clock((t.RunTimeTicks ?? 0) / TICKS),
        current: t.Id === playing?.Id,
        run: () => go('song', t.Id),
        play: () => playMusic(tracks, i),
        item: t,
    }));

    /** Leaves for wherever the album was opened from, where the preview shows that it was added. */
    const add = () => {
        if (tracks.length) {
            player.enqueue(tracks);
            back();
        }
    };

    const actions: Line[] = [
        { id: 'shuffle', text: 'shuffle album', run: () => playMusic(shuffled(tracks)) },
        { id: 'next', text: 'play next', run: () => player.enqueue(tracks, true) },
        ...(album ? [favorite(album, refresh)] : []),
    ];

    return (
        <SlideDeck
            id={id}
            heading={album && [album.Name, ...facts(album)]}
            picture={album && { src: primaryImage(album), shape: 'square' }}
            commands={[
                {
                    id: 'add',
                    label: 'add to now playing',
                    icon: 'add',
                    run: add,
                },
                {
                    id: 'play',
                    label: 'play album',
                    icon: 'play',
                    run: () => playMusic(tracks),
                },
            ]}
            slides={[
                { title: 'album', content: <Lines lines={lines} memoryKey={`deck.${id}.line`} /> },
                { title: 'actions', content: <Lines lines={actions} /> },
            ]}
            error={album ? undefined : error}
            {...showing}
        />
    );
}
