import { Item } from '../../api/types';

/** Deals covers in random order and only repeats one after all others had their turn. */
export function dealer(covers: Item[]) {
    let pile: Item[] = [];

    return () => {
        if (!pile.length) {
            pile = covers
                .map((c) => [Math.random(), c] as const)
                .sort((a, b) => a[0] - b[0])
                .map(([, c]) => c);
        }

        return pile.pop()!;
    };
}
