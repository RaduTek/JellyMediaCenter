import { useState } from 'react';
import { VERSION } from '../../api/constants';
import { memory } from '../../lib/memory';
import { cameBack, go } from '../../lib/router';
import { Section } from './Sections';

export function SectionList({ page, sections }: { page: string; sections: Section[] }) {
    // Coming back from a page selects it again.
    const [first] = useState(() => (cameBack() ? (memory.get(page) ?? 0) : 0));

    const open = (at: number) => {
        memory.set(page, at);
        go(page, sections[at].id);
    };

    return (
        <>
            {sections.map(({ id, title }, i) => (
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
