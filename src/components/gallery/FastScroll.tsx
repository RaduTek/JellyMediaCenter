import { useEffect, useState } from 'react';
import { primaryImage } from '../../api/images';
import { Item } from '../../api/types';
import { FastItem } from './FastItem';
import { FastRun } from './fastRun';
import { Shape } from './shapes';

/** As long as the longest animation of an item that leaves. */
const LEAVE = 250;

/** In front of the wall during a fast run: the item it has got to, and how far that is. */
export function FastScroll({
    items,
    shown,
    shape,
}: {
    items: Item[];
    shown: { run: FastRun; index: number } | null;
    /** That of the covers on the wall. */
    shape: Shape;
}) {
    const [leaving, setLeaving] = useState<number | null>(null);
    const index = shown?.index;

    useEffect(() => {
        if (index === undefined) {
            return;
        }

        // Have the next picture ready before it is its turn.
        const next = primaryImage(items[shown!.run.next]);

        if (next) {
            new Image().src = next;
        }

        return () => setLeaving(index);
    }, [index]);

    useEffect(() => {
        const timer = setTimeout(() => setLeaving(null), LEAVE);

        return () => clearTimeout(timer);
    }, [leaving]);

    if (index === undefined && leaving === null) {
        return null;
    }

    const visible = [leaving, index].filter((i) => i !== null && i !== undefined);
    const unique = [...new Set(visible)].filter((i) => items[i]);
    const classes = ['fast-scroll', shape, shown?.run.dir === -1 && 'back'];
    const at = (index ?? leaving ?? 0) / Math.max(1, items.length - 1);

    return (
        <div className={classes.filter(Boolean).join(' ')} aria-hidden>
            {unique.map((i) => (
                <FastItem key={i} item={items[i]} shape={shape} leaving={i !== index} />
            ))}
            {shown && (
                <div className="fast-place">
                    <i style={{ transform: `translateX(${at * 100}%)` }} />
                </div>
            )}
        </div>
    );
}
