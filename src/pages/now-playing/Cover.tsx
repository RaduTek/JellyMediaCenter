import { useEffect, useRef, useState } from 'react';
import { primaryImage } from '../../api/images';
import { Item } from '../../api/types';
import { PlayState } from '../../components/play-state/PlayState';
import { Note } from '../../icons';
import { still } from '../../lib/motion';
import { player } from '../../player/Player';
import { Place } from './place';

/** Clicking the cover must not take the selection away from the commands. */
const keepFocus = (e: React.MouseEvent) => e.preventDefault();

/** The picture of the album. A click pauses and resumes, as it does on a film. */
export function Cover({ item, resting }: { item: Item; resting: Place | null }) {
    const art = primaryImage(item, 720);
    const box = useRef<HTMLDivElement>(null);
    const [shown, setShown] = useState(art);

    useEffect(() => {
        if (art === shown) {
            return;
        }

        if (!resting || still()) {
            return setShown(art);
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

        const t = setTimeout(() => setShown(art), 350);

        return () => clearTimeout(t);
    }, [art]);

    return (
        <div className="np-cover">
            <div ref={box} data-tap onMouseDown={keepFocus} onClick={() => player.toggle()}>
                {shown ? (
                    <img src={shown} alt="" draggable={false} />
                ) : (
                    <Note className="np-note" aria-hidden />
                )}
                <PlayState />
            </div>
        </div>
    );
}
