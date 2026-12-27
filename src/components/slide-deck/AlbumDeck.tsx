import { TICKS } from '../../api/constants';
import { primaryImage } from '../../api/images';
import { getItem } from '../../api/library';
import { clock, facts } from '../../lib/format';
import { useData } from '../../lib/useData';
import { player } from '../../player/Player';
import { albumTracks } from '../../player/actions';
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
        run: () => void player.play(tracks, i),
        item: t,
    }));

    const actions: Line[] = [
        { id: 'shuffle', text: 'shuffle album', run: () => void player.play(shuffled(tracks)) },
        { id: 'next', text: 'play next', run: () => void player.enqueue(tracks, true) },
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
                    run: () => void player.enqueue(tracks),
                },
                {
                    id: 'play',
                    label: 'play album',
                    icon: 'play',
                    run: () => void player.play(tracks),
                },
            ]}
            slides={[
                { title: 'album', content: <Lines lines={lines} /> },
                { title: 'actions', content: <Lines lines={actions} /> },
            ]}
            error={album ? undefined : error}
            {...showing}
        />
    );
}
