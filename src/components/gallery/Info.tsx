import { useEffect, useState } from 'react';
import { getItem } from '../../api/library';
import { Item } from '../../api/types';
import { episodeFacts, facts } from '../../lib/format';
import { useData } from '../../lib/useData';
import { Shape } from './shapes';

/** What is selected, in up to three lines below the gallery. */
export function Info({
    item,
    shape,
    ref,
}: {
    item: Item;
    shape: Shape;
    ref?: React.Ref<HTMLDivElement>;
}) {
    // Lists come without the number of tracks; ask for it once the selection rests on an album.
    const [resting, setResting] = useState('');

    useEffect(() => {
        if (item.Type !== 'MusicAlbum') {
            return;
        }

        const t = setTimeout(() => setResting(item.Id), 250);

        return () => clearTimeout(t);
    }, [item]);

    const { data } = useData(`item.${resting}`, () =>
        resting ? getItem(resting) : Promise.resolve(null),
    );

    const known = data?.Id === item.Id ? data : item;
    const inSeason = shape === 'episode' && item.Type === 'Episode';
    const [second, third] = inSeason ? episodeFacts(known) : facts(known);

    return (
        <div className="gallery-info" ref={ref}>
            <strong>{item.Name}</strong>
            <span>{second}</span>
            <span>{third}</span>
        </div>
    );
}
