import { getItems } from '../api/library';
import { ItemList, Query } from '../api/types';

/** What a library of home videos and photos can hold. Jellyfin itself does not tell them apart. */
export type Part = 'pictures' | 'videos';

export const PARTS: Part[] = ['pictures', 'videos'];

const TYPES: Record<Part, string> = { pictures: 'Photo', videos: 'Video' };

async function holds(parentId: string, part: Part) {
    const { Items } = await getItems({
        parentId,
        recursive: true,
        includeItemTypes: TYPES[part],
        limit: 1,
    });

    return Items.length > 0;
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
        includeItemTypes: `Folder,PhotoAlbum,${TYPES[part]}`,
        ...query,
    });

    const checks = list.Items.map((item) => !item.IsFolder || holds(item.Id, part));
    const kept = await Promise.all(checks);
    const Items = list.Items.filter((_item, i) => kept[i]);

    return { Items, TotalRecordCount: Items.length };
}
