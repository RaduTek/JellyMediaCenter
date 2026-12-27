import { Item, ItemList } from '../../api/types';
import { Gallery } from '../../components/gallery/Gallery';
import { Part } from '../../lib/homeLibraries';
import { openItem } from '../../lib/openItem';
import { useData } from '../../lib/useData';
import { FlyIn } from './FlyIn';
import { asEntry } from './actions';
import { PageAction } from './types';

export function Contents(p: {
    cacheKey: string;
    load: () => Promise<ItemList>;
    viewId: string;
    /** Which part of a home library is shown. */
    part?: Part;
    actions?: PageAction[];
    onOpen?: (i: Item) => void;
}) {
    const { data, error } = useData(p.cacheKey, p.load);

    if (!data) {
        return error ? <p className="notice">{error}</p> : <p className="loading">Loading</p>;
    }

    if (!data.Items.length) {
        return (
            <FlyIn>
                <p className="notice">There is nothing here yet.</p>
            </FlyIn>
        );
    }

    return (
        <FlyIn>
            <Gallery
                key={p.cacheKey}
                memoryKey={p.cacheKey}
                items={data.Items}
                onOpen={p.onOpen ?? ((i) => openItem(i, p.viewId, p.part))}
                viewId={p.viewId}
                part={p.part}
                library={p.actions?.map(asEntry)}
            />
        </FlyIn>
    );
}
