import { Item, ItemList } from '../../api/types';
import { Gallery } from '../../components/gallery/Gallery';
import { openItem } from '../../lib/openItem';
import { useData } from '../../lib/useData';
import { FlyIn } from './FlyIn';
import { asEntry } from './actions';
import { PageAction } from './types';

export function Contents(p: {
    cacheKey: string;
    load: () => Promise<ItemList>;
    viewId: string;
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
                onOpen={p.onOpen ?? ((i) => openItem(i, p.viewId))}
                viewId={p.viewId}
                library={p.actions?.map(asEntry)}
            />
        </FlyIn>
    );
}
