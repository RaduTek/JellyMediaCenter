import { useState } from 'react';
import { primaryImage } from '../../api/images';
import { Item } from '../../api/types';
import { unit } from '../../lib/unit';

/** Width and height of a cover on the wall. */
export const TILE = 124;

/** Milliseconds within which every cover has begun to fall. */
const SPREAD = 3000;

export function Tile({ x, y, deal }: { x: number; y: number; deal: () => Item }) {
    const [delay] = useState(() => Math.round(Math.random() * SPREAD));

    const [src] = useState(() => {
        const pixels = TILE * unit() * devicePixelRatio;

        return primaryImage(deal(), [160, 240, 320].find((h) => h >= pixels) ?? 480);
    });

    const [loaded, setLoaded] = useState(false);

    return (
        <img
            className={loaded ? 'fallen' : ''}
            src={src}
            alt=""
            draggable={false}
            onLoad={() => setLoaded(true)}
            // Whatever falls later lands on top of its neighbours.
            style={{
                left: `calc(${x} * var(--u))`,
                top: `calc(${y} * var(--u))`,
                zIndex: delay,
                animationDelay: `${delay}ms`,
            }}
        />
    );
}
