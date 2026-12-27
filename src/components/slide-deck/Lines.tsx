import { useLayoutEffect, useRef } from 'react';
import { Item } from '../../api/types';
import { Check } from '../../icons';
import { memory } from '../../lib/memory';
import { cameBack } from '../../lib/router';
import { menuFor } from '../context-menu/menuFor';

export interface Line {
    id: string;
    text: string;
    end?: string;
    section?: string;
    current?: boolean;
    /** Shows a tick mark before the text, in the gutter to the left. */
    checked?: boolean;
    run?: () => void;
    /** What playing it from its menu does, if that is not what selecting it does. */
    play?: () => void;
    /** What the line stands for, if it has a menu. */
    item?: Item;
}

/**
 * Selectable lines, optionally under small headings. With a memory key, the line that led to
 * another deck is selected again on the way back.
 */
export function Lines({ lines, memoryKey }: { lines: Line[]; memoryKey?: string }) {
    const box = useRef<HTMLDivElement>(null);

    // Runs before the deck itself would select its usual command.
    useLayoutEffect(() => {
        const at = memoryKey && cameBack() ? memory.get(memoryKey) : undefined;

        if (at === undefined) {
            return;
        }

        memory.delete(memoryKey!);
        const line = box.current!.querySelectorAll<HTMLElement>('.deck-line')[at];
        line?.focus({ preventScroll: true });
        line?.scrollIntoView({ block: 'nearest' });
    }, [memoryKey]);

    const choose = (line: Line, at: number) => {
        if (memoryKey) {
            memory.set(memoryKey, at);
        }

        line.run?.();
    };

    return (
        <div className="deck-scroll" ref={box}>
            {lines.map((l, i) => (
                <div key={l.id}>
                    {l.section && <h3>{l.section}</h3>}
                    <button
                        data-nav
                        className={l.current ? 'deck-line current' : 'deck-line'}
                        onClick={() => choose(l, i)}
                        onContextMenu={l.item && menuFor(l.item, { open: l.play ?? l.run })}
                    >
                        {l.checked && <Check className="deck-check" aria-hidden />}
                        <span>{l.text}</span>
                        {l.end && <span>{l.end}</span>}
                    </button>
                </div>
            ))}
        </div>
    );
}
