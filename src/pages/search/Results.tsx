import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { getViews } from '../../api/library';
import { Item } from '../../api/types';
import { ScrollArrows } from '../../components/list-page/ScrollArrows';
import { memory } from '../../lib/memory';
import { select } from '../../lib/selection';
import { useData } from '../../lib/useData';
import { Result } from './Result';

interface Props {
    items: Item[];
    /** Where the selected one is remembered. */
    slot: string;
    /** Selects the one that was opened, because the page was returned to. */
    returning: boolean;
}

export function Results({ items, slot, returning }: Props) {
    const list = useRef<HTMLDivElement>(null);
    const [selected, setSelected] = useState<Item | null>(null);
    const { data: views } = useData('views', getViews);
    // Artists are shown as a part of it.
    const music = views?.Items.find((view) => view.CollectionType === 'music')?.Id;

    useLayoutEffect(() => {
        if (returning) {
            const row = list.current!.children[memory.get(slot) ?? 0];
            row?.querySelector('button')?.focus({ preventScroll: true });
            row?.scrollIntoView({ block: 'nearest' });
        }
    }, []);

    // For the play button.
    useEffect(() => (selected ? select({ item: selected }) : undefined), [selected]);

    const onSelect = (at: number) => {
        memory.set(slot, at);
        setSelected(items[at]);
    };

    return (
        <>
            <div className="list rows" ref={list}>
                {items.map((item, i) => (
                    <Result key={item.Id} item={item} music={music} onSelect={() => onSelect(i)} />
                ))}
            </div>
            <ScrollArrows list={list} count={items.length} />
        </>
    );
}
