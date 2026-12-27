import { useState } from 'react';
import { VERSION } from '../../api/constants';
import { memory } from '../../lib/memory';
import { cameBack, go } from '../../lib/router';
import { PARTS } from './parts';

const SLOT = 'settings';

export function PartList() {
    // Coming back from a page selects it again.
    const [first] = useState(() => (cameBack() ? (memory.get(SLOT) ?? 0) : 0));

    const open = (at: number) => {
        memory.set(SLOT, at);
        go('settings', PARTS[at].id);
    };

    return (
        <>
            {PARTS.map(({ id, title }, i) => (
                <button
                    key={id}
                    className="btn wide"
                    data-nav
                    data-autofocus={i === first || undefined}
                    autoFocus={i === first}
                    onClick={() => open(i)}
                >
                    {title}
                </button>
            ))}
            <p className="facts">Jelly Media Center {VERSION}</p>
        </>
    );
}
