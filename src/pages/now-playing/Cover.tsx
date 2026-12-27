import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { primaryImage } from '../../api/images';
import { Item } from '../../api/types';
import { PlayState } from '../../components/play-state/PlayState';
import { still } from '../../lib/motion';
import { player } from '../../player/Player';
import { usePlayer } from '../../player/usePlayer';
import { Art } from './Art';
import { Place } from './place';
import { useSwipe, Way } from './useSwipe';

interface Props {
    item: Item;
    resting: Place | null;
    /** The covers begin to follow a finger, or have come to rest again. */
    onSwipe: (active: boolean) => void;
}

/** Clicking the cover must not take the selection away from the commands. */
const keepFocus = (e: React.MouseEvent) => e.preventDefault();

/** The song a swipe leads to, if there is one. */
function neighbour(way: Way): Item | undefined {
    const { queue, index } = player.state;

    if (way < 0) {
        return queue[index - 1];
    }

    return player.hasNext() ? queue[(index + 1) % queue.length] : undefined;
}

/**
 * The picture of the album. A click pauses and resumes, as it does on a film, and a swipe slides to
 * the picture of the next or the previous song and plays that.
 */
export function Cover({ item, resting, onSwipe }: Props) {
    // The neighbours change with the queue and with "repeat".
    usePlayer();
    const box = useRef<HTMLDivElement>(null);
    const strip = useRef<HTMLDivElement>(null);
    const [shown, setShown] = useState(item);

    const changes = primaryImage(item, 720) !== primaryImage(shown, 720);
    const shrinks = changes && !!resting && !still();

    if (item !== shown && !shrinks) {
        setShown(item);
    }

    useEffect(() => {
        if (!shrinks) {
            return;
        }

        // Shrinks towards the text and comes back as the next album.
        const transformOrigin = resting === 'right' ? '0 50%' : '100% 50%';

        box.current!.animate(
            [
                { transformOrigin, scale: 1, easing: 'ease-in-out' },
                { transformOrigin, scale: 0.25, offset: 0.2, easing: 'ease-in-out' },
                { transformOrigin, scale: 0.95, offset: 0.4, easing: 'ease-out' },
                { transformOrigin, scale: 1 },
            ],
            2500,
        );

        const t = setTimeout(() => setShown(item), 350);

        return () => clearTimeout(t);
    }, [item]);

    const go = (way: Way) => {
        const song = neighbour(way);

        if (!song) {
            return;
        }

        // At once, so that the covers can return to the middle in the same frame.
        flushSync(() => {
            setShown(song);
            void (way > 0 ? player.next() : player.previous());
        });
    };

    useSwipe({
        box,
        strip,
        canGo: (way) => !!neighbour(way),
        onGo: go,
        onBegin: () => onSwipe(true),
        onEnd: () => onSwipe(false),
    });

    const settled = item === shown;
    const before = settled ? neighbour(-1) : undefined;
    const after = settled ? neighbour(1) : undefined;

    // A song keeps its element when it takes the middle, so that its picture never flickers. The
    // same song can also be on both sides of a short queue.
    const repeated = after?.Id === shown.Id || after?.Id === before?.Id;
    const beforeKey = before?.Id === shown.Id ? 'before' : before?.Id;
    const afterKey = repeated ? 'after' : after?.Id;

    return (
        <div className="np-cover">
            <div
                ref={box}
                data-tap
                data-swipe
                onMouseDown={keepFocus}
                onClick={() => player.toggle()}
            >
                <div className="np-frame">
                    <div className="np-strip" ref={strip}>
                        {before && <Art key={beforeKey} song={before} place={-1} />}
                        <Art key={shown.Id} song={shown} place={0} />
                        {after && <Art key={afterKey} song={after} place={1} />}
                    </div>
                </div>
                <PlayState />
            </div>
        </div>
    );
}
