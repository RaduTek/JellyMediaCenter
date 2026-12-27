import { memo, useLayoutEffect, useRef } from 'react';
import { Item } from '../../api/types';
import { ScrollArrows } from '../../components/list-page/ScrollArrows';
import { keysOf } from './keysOf';
import { Song } from './Song';

interface Props {
    queue: Item[];
    index: number;
    paused: boolean;
}

/** Kept from rendering again with every second that is played, because it can be long. */
export const Songs = memo(function Songs({ queue, index, paused }: Props) {
    const list = useRef<HTMLDivElement>(null);
    const keys = keysOf(queue);

    // Follows the music, unless someone is choosing a song.
    useLayoutEffect(() => {
        const box = list.current!;

        if (!box.contains(document.activeElement)) {
            box.children[index]?.scrollIntoView({ block: 'nearest' });
        }
    }, [queue, index]);

    return (
        <>
            <div className="list rows" ref={list} data-group>
                {queue.map((song, i) => (
                    <Song
                        key={keys[i]}
                        song={song}
                        at={i}
                        playing={i === index}
                        moving={i === index && !paused}
                    />
                ))}
            </div>
            <ScrollArrows list={list} count={queue.length} />
        </>
    );
});
