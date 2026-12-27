import { Item } from '../../api/types';

/** A key for every song that moves along with it. The same song may be in the list repeatedly. */
export function keysOf(queue: Item[]) {
    const seen = new Map<string, number>();

    return queue.map(({ Id }) => {
        const count = seen.get(Id) ?? 0;
        seen.set(Id, count + 1);

        return `${Id}.${count}`;
    });
}
