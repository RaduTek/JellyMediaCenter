import { useState } from 'react';
import { useHiddenLibraries } from '../../lib/hiddenLibraries';
import { Library } from '../../lib/libraries';
import { TYPE_NAMES } from '../../lib/libraryTypes';
import { memory } from '../../lib/memory';
import { cameBack, go } from '../../lib/router';

const SLOT = 'settings.library';

/** Every library with what it is taken for. */
export function LibraryList({ libraries }: { libraries: Library[] }) {
    const hidden = useHiddenLibraries();
    // Coming back from one selects it again.
    const [first] = useState(() => (cameBack() ? (memory.get(SLOT) ?? 0) : 0));

    const open = (at: number) => {
        memory.set(SLOT, at);
        go('settings', 'library', libraries[at].Id);
    };

    return (
        <div className="list library-list">
            {libraries.map(({ Id, Name, type }, i) => (
                <button
                    key={Id}
                    className="btn wide"
                    data-nav
                    data-autofocus={i === first || undefined}
                    autoFocus={i === first}
                    onClick={() => open(i)}
                >
                    <span>{Name}</span>
                    <span>{hidden.includes(Id) ? 'Not shown' : TYPE_NAMES[type]}</span>
                </button>
            ))}
        </div>
    );
}
