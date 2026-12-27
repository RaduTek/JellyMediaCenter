import { useLayoutEffect, useRef, useState } from 'react';
import { Layer } from './Layer';
import { Way } from './travel';

/** Keeps the contents of the tabs that were just left for as long as they take to fly out. */
export function TabContents(p: { id: string; at: number; children: React.ReactNode }) {
    const [now, setNow] = useState({ id: p.id, at: p.at, way: 0 });
    const [left, setLeft] = useState<{ id: string; way: number; node: React.ReactNode }[]>([]);
    const node = useRef(p.children);

    if (now.id !== p.id) {
        const way = Math.sign(p.at - now.at);

        // Going into a genre and the like is no change of tab, it just replaces what was there.
        if (way) {
            const others = left.filter((l) => l.id !== p.id);
            setLeft([...others, { id: now.id, way, node: node.current }]);
        } else {
            setLeft([]);
        }

        setNow({ id: p.id, at: p.at, way });
    }

    useLayoutEffect(() => {
        node.current = p.children;
    });

    const remove = (id: string) => setLeft((all) => all.filter((l) => l.id !== id));
    const layers = [...left, { id: p.id, way: 0, node: p.children }];

    return (
        <>
            {layers.map((l) => (
                <Layer key={l.id} away={l.way} onGone={() => remove(l.id)}>
                    <Way value={now.way}>{l.node}</Way>
                </Layer>
            ))}
        </>
    );
}
