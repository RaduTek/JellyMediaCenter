import { useEffect, useMemo, useState } from 'react';
import { flushSync } from 'react-dom';
import { getItems } from '../../api/library';
import { Item } from '../../api/types';
import { screenSize } from '../../lib/screen';
import { unit } from '../../lib/unit';
import { TILE, Tile } from './Tile';
import { dealer } from './dealer';

/** The wall starts this far outside the left edge. */
const BLEED = 100;
/** Fewer different covers than this do not make a wall. */
const ENOUGH = 6;

const measure = () => ({
    columns: Math.ceil((screenSize.width / unit() + BLEED) / TILE),
    // One more than fit, waiting above the screen.
    rows: Math.ceil(screenSize.height / unit() / TILE) + 1,
});

export function Wall({ moving }: { moving: boolean }) {
    const [covers, setCovers] = useState<Item[]>([]);
    const [size, setSize] = useState(measure);
    /**
     * Rows that have come in since the start. Also the number of the topmost row; the ones below
     * count down.
     */
    const [top, setTop] = useState(0);
    const deal = useMemo(() => dealer(covers), [covers]);

    useEffect(() => {
        let live = true;

        // Not through useData: a refresh after every song would replace the whole wall.
        getItems({
            recursive: true,
            includeItemTypes: 'MusicAlbum',
            imageTypes: 'Primary',
            sortBy: 'Random',
            limit: 200,
        }).then(
            (list) => {
                if (live) {
                    setCovers(list.Items.filter((i) => i.ImageTags?.Primary));
                }
            },
            () => {}, // the plain background is fine too
        );

        const resize = () => setSize(measure());
        window.addEventListener('resize', resize);

        return () => {
            live = false;
            window.removeEventListener('resize', resize);
        };
    }, []);

    if (covers.length < ENOUGH) {
        return null;
    }

    // The drift jumps back by one row here; the rows have to move down in the very same frame.
    const onLap = (e: React.AnimationEvent) => {
        if (e.target === e.currentTarget) {
            flushSync(() => setTop((n) => n + 1));
        }
    };

    return (
        <div className={moving ? 'mosaic-wall' : 'mosaic-wall static'} onAnimationIteration={onLap}>
            {/* Flat, because React only recognises a moved tile among its direct siblings. */}
            {Array.from({ length: size.rows }, (_, r) =>
                Array.from({ length: size.columns }, (_, c) => (
                    <Tile
                        key={`${top - r}.${c}`}
                        x={c * TILE - BLEED}
                        y={(r - 1) * TILE}
                        deal={deal}
                    />
                )),
            ).flat()}
        </div>
    );
}
