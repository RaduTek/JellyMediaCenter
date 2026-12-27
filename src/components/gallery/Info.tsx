import { useEffect, useState } from 'react';
import { getItem } from '../../api/library';
import { Item } from '../../api/types';
import { facts } from '../../lib/format';
import { useData } from '../../lib/useData';

/** What is selected, in up to three lines below the gallery. */
export function Info({ item }: { item: Item }) {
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

    const [second, third] = facts(data?.Id === item.Id ? data : item);

    return (
        <div className="gallery-info">
            <strong>{item.Name}</strong>
            <span>{second}</span>
            <span>{third}</span>
        </div>
    );
}
