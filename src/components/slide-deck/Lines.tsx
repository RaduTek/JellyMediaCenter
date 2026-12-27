import { Item } from '../../api/types';
import { menuFor } from '../context-menu/menuFor';

export interface Line {
    id: string;
    text: string;
    end?: string;
    section?: string;
    current?: boolean;
    run?: () => void;
    /** What the line stands for, if it has a menu. */
    item?: Item;
}

/** Selectable lines, optionally under small headings. */
export function Lines({ lines }: { lines: Line[] }) {
    return (
        <div className="deck-scroll">
            {lines.map((l) => (
                <div key={l.id}>
                    {l.section && <h3>{l.section}</h3>}
                    <button
                        data-nav
                        className={l.current ? 'deck-line current' : 'deck-line'}
                        onClick={l.run}
                        onContextMenu={l.item && menuFor(l.item, { open: l.run })}
                    >
                        <span>{l.text}</span>
                        {l.end && <span>{l.end}</span>}
                    </button>
                </div>
            ))}
        </div>
    );
}
