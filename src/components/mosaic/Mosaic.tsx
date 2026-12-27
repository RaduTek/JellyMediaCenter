import { useEffect, useState } from 'react';
import { musicBackground } from '../../lib/musicBackground';
import { Wall } from './Wall';

/**
 * The wall of album covers behind music, after AlbumArtBackground.xml. Covers fall into place one
 * by one, then the whole wall drifts down, and new rows come in at the top. It can also be
 * set to stand still, and then the covers only fade in. Measures are the
 * original's, in "u".
 */

const FADE = 500;

/** Stays while going between the player and the start menu, which adds a glow behind its strip. */
export function Mosaic({ on }: { on: 'start' | 'playing' | null }) {
    const [last, setLast] = useState(on);

    useEffect(() => {
        if (on) {
            return setLast(on);
        }

        const t = setTimeout(() => setLast(null), FADE);

        return () => clearTimeout(t);
    }, [on]);

    const shown = on ?? last;

    if (!shown) {
        return null;
    }

    return (
        <div className={`mosaic ${on ? '' : 'leaving'}`} aria-hidden>
            <Wall moving={musicBackground() === 'moving'} />
            <i className={shown === 'start' ? 'shown' : ''} />
        </div>
    );
}
