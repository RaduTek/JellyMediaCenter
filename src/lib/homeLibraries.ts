import { getItems } from '../api/library';
import { Item, ItemList, Query } from '../api/types';

/** What a library of home videos and photos can hold. Jellyfin itself does not tell them apart. */
export type Part = 'pictures' | 'videos';

export const PARTS: Part[] = ['pictures', 'videos'];

const TYPES: Record<Part, string> = { pictures: 'Photo', videos: 'Video' };

/** How many folders are looked into at once, so a flat one does not flood the server. */
const CONCURRENCY = 6;

async function holds(parentId: string, part: Part) {
    const { Items } = await getItems({
        parentId,
        recursive: true,
        includeItemTypes: TYPES[part],
        limit: 1,
    });

    return Items.length > 0;
}

/** Runs a check on each item, at most a few at a time, keeping the order of the list. */
async function mapBounded<T, R>(items: T[], limit: number, work: (item: T) => Promise<R>) {
    const results = new Array<R>(items.length);
    let next = 0;

    async function worker() {
        while (next < items.length) {
            const index = next;
            next++;
            results[index] = await work(items[index]);
        }
    }

    const count = Math.min(limit, items.length);
    const workers = Array.from({ length: count }, () => worker());
    await Promise.all(workers);

    return results;
}

/** Which of the two are in a library. */
export async function findParts(id: string) {
    // One that cannot be looked into is offered as both, rather than not at all.
    const checks = PARTS.map((part) => holds(id, part).catch(() => true));
    const found = await Promise.all(checks);

    return PARTS.filter((_part, i) => found[i]);
}

/** The contents of a folder, without the other part and the folders that hold nothing else. */
export async function getPart(parentId: string, part: Part, query: Query): Promise<ItemList> {
    const list = await getItems({
        parentId,
        recursive: false,
        includeItemTypes: `Folder,PhotoAlbum,${TYPES[part]}`,
        ...query,
    });

    const keep = (item: Item) => {
        if (!item.IsFolder) {
            return Promise.resolve(true);
        }

        // One that cannot be looked into is kept, rather than silently dropped.
        return holds(item.Id, part).catch(() => true);
    };

    const kept = await mapBounded(list.Items, CONCURRENCY, keep);
    const Items = list.Items.filter((_item, i) => kept[i]);

    return { Items, TotalRecordCount: Items.length };
}
