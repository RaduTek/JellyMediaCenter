import { Item, ItemList } from '../../api/types';
import { Gallery } from '../../components/gallery/Gallery';
import { Shape } from '../../components/gallery/shapes';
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
    /** Where it is not the usual one for these items. */
    shape?: Shape;
    /** The id of the item to begin with. */
    startId?: string;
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

    const start = data.Items.findIndex((i) => i.Id === p.startId);

    return (
        <FlyIn>
            <Gallery
                key={p.cacheKey}
                memoryKey={p.cacheKey}
                items={data.Items}
                onOpen={p.onOpen ?? ((i) => openItem(i, p.viewId, p.part))}
                viewId={p.viewId}
                part={p.part}
                shape={p.shape}
                start={Math.max(0, start)}
                library={p.actions?.map(asEntry)}
            />
        </FlyIn>
    );
}
