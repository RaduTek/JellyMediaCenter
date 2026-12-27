import { memo, useLayoutEffect, useRef } from 'react';
import { Item } from '../../api/types';
import { ScrollArrows } from '../../components/list-page/ScrollArrows';
import { player } from '../../player/Player';
import { EditSong } from './EditSong';
import { keysOf } from './keysOf';

export const EditSongs = memo(function EditSongs({ queue }: { queue: Item[] }) {
    const list = useRef<HTMLDivElement>(null);
    const removed = useRef<number | null>(null);
    const keys = keysOf(queue);

    useLayoutEffect(() => {
        const box = list.current!;

        // The song that takes the place of a removed one can be removed right away.
        if (removed.current !== null) {
            const at = Math.min(removed.current, queue.length - 1);
            const button = box.children[at]?.querySelector<HTMLElement>('.remove');
            button?.focus({ preventScroll: true });
            removed.current = null;
        }

        // A song that is moved stays selected and in sight.
        if (box.contains(document.activeElement)) {
            document.activeElement!.scrollIntoView({ block: 'nearest' });
        }
    }, [queue]);

    const remove = (at: number) => {
        removed.current = at;
        player.remove(at);
    };

    return (
        <>
            <div className="list rows" ref={list}>
                {queue.map((song, i) => (
                    <EditSong
                        key={keys[i]}
                        song={song}
                        first={i === 0}
                        last={i === queue.length - 1}
                        onMove={(by) => player.move(i, i + by)}
                        onRemove={() => remove(i)}
                    />
                ))}
            </div>
            <ScrollArrows list={list} count={queue.length} />
        </>
    );
});
