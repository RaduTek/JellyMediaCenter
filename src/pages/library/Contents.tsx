import { useContext, useRef, useState } from 'react';
import { Item, ItemList } from '../../api/types';
import { Arrival } from '../../components/gallery/arrival';
import { Gallery } from '../../components/gallery/Gallery';
import { Shape } from '../../components/gallery/shapes';
import { useView } from '../../components/gallery/views';
import { Throbber } from '../../components/throbber/Throbber';
import { Part } from '../../lib/homeLibraries';
import { openItem } from '../../lib/openItem';
import { cameBack } from '../../lib/router';
import { useData } from '../../lib/useData';
import { FlyIn } from './FlyIn';
import { Way } from './travel';
import { PageAction } from './types';

function initialArrival(way: number): Arrival | undefined {
    if (way) {
        return undefined;
    }

    return cameBack() ? 'return' : 'enter';
}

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
    const way = useContext(Way);
    const [arrival] = useState(() => initialArrival(way));
    const firstShape = useRef<Shape | '' | null>(null);
    const { data, error } = useData(p.cacheKey, p.load);
    const view = useView(data?.Items ?? []);

    if (!data) {
        return error ? <p className="notice">{error}</p> : <Throbber />;
    }

    if (!data.Items.length) {
        return (
            <FlyIn>
                <p className="notice">There is nothing here yet.</p>
            </FlyIn>
        );
    }

    const usual = p.part === 'videos' ? 'video' : view.shape;
    const shape = p.shape ?? usual;
    const start = data.Items.findIndex((i) => i.Id === p.startId);

    // Switching between normal and large covers remounts the gallery without arriving anew.
    if (firstShape.current === null) {
        firstShape.current = shape;
    } else if (firstShape.current !== shape) {
        firstShape.current = '';
    }

    return (
        <FlyIn>
            <Gallery
                // Another view is another gallery, which begins with the same item.
                key={`${p.cacheKey}.${shape}`}
                memoryKey={p.cacheKey}
                items={data.Items}
                onOpen={p.onOpen ?? ((i) => openItem(i, p.viewId, p.part))}
                viewId={p.viewId}
                part={p.part}
                shape={shape}
                start={Math.max(0, start)}
                views={p.shape ? undefined : view.entries}
                hasCommands={!!p.actions}
                arrival={shape === firstShape.current ? arrival : undefined}
            />
        </FlyIn>
    );
}
