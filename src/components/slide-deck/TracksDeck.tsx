import { TICKS } from '../../api/constants';
import { primaryImage } from '../../api/images';
import { getItem } from '../../api/library';
import { Item, ItemList } from '../../api/types';
import { clock, facts } from '../../lib/format';
import { back, go } from '../../lib/router';
import { useData } from '../../lib/useData';
import { player } from '../../player/Player';
import { playMusic } from '../../player/actions';
import { shuffled } from '../../player/shuffled';
import { usePlayer } from '../../player/usePlayer';
import { Line, Lines } from './Lines';
import { SlideDeck } from './SlideDeck';
import { favorite } from './favorite';
import { Showing } from './types';

interface Props extends Showing {
    id: string;
    /** What it is called in the titles and commands. */
    kind: 'album' | 'playlist';
    load: (id: string) => Promise<ItemList>;
}

/** What the server says about the length of a playlist is far off, so it is counted here. */
function measured(playlist: Item, tracks: Item[]): Item {
    const RunTimeTicks = tracks.reduce((sum, track) => sum + (track.RunTimeTicks ?? 0), 0);

    return { ...playlist, ChildCount: tracks.length, RunTimeTicks };
}

/** The songs of an album or a playlist. */
export function TracksDeck({ id, kind, load, ...showing }: Props) {
    const { data: item, error, refresh } = useData(`item.${id}`, () => getItem(id));
    const { data } = useData(`tracks.${id}`, () => load(id));
    const { item: playing } = usePlayer();
    const tracks = data?.Items ?? [];

    const counted = item && kind === 'playlist' ? measured(item, tracks) : item;

    // A song goes on with the playlist it was opened from; otherwise with its album.
    const origin = kind === 'playlist' ? [id] : [];

    const lines = tracks.map((t, i) => ({
        // A playlist may have the same song twice.
        id: `${i}.${t.Id}`,
        text: t.Name,
        end: clock((t.RunTimeTicks ?? 0) / TICKS),
        current: t.Id === playing?.Id,
        run: () => go('song', t.Id, ...origin),
        play: () => playMusic(tracks, i),
        item: t,
    }));

    /** Leaves for wherever the deck was opened from, where the preview shows that it was added. */
    const add = () => {
        if (tracks.length) {
            player.enqueue(tracks);
            back();
        }
    };

    const actions: Line[] = [
        { id: 'shuffle', text: `shuffle ${kind}`, run: () => playMusic(shuffled(tracks)) },
        { id: 'next', text: 'play next', run: () => player.enqueue(tracks, true) },
        ...(item ? [favorite(item, refresh)] : []),
    ];

    return (
        <SlideDeck
            id={id}
            heading={counted && [counted.Name, ...facts(counted)]}
            picture={item && { src: primaryImage(item), shape: 'square' }}
            commands={[
                {
                    id: 'add',
                    label: 'add to now playing',
                    icon: 'add',
                    run: add,
                },
                {
                    id: 'play',
                    label: `play ${kind}`,
                    icon: 'play',
                    run: () => playMusic(tracks),
                },
            ]}
            slides={[
                { title: kind, content: <Lines lines={lines} memoryKey={`deck.${id}.line`} /> },
                { title: 'actions', content: <Lines lines={actions} /> },
            ]}
            error={item ? undefined : error}
            {...showing}
        />
    );
}
