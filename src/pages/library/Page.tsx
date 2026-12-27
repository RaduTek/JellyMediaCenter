import { LIBRARY } from '../../icons';
import { PageAction } from './types';

/** Left and right stop at the ends of the row instead of moving on to something else. */
function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
    }
}

/** The one layout shared by everything that shows a wall of covers. */
export function Page(p: {
    /** Our own titles are written in lowercase; names of things keep their capitals. */
    title?: string;
    actions?: PageAction[];
    header?: React.ReactNode;
    children: React.ReactNode;
}) {
    return (
        <main className="screen lib">
            <div className="lib-stage">
                {p.children}
                <header className="lib-head">
                    {p.title && <h1 className="lib-title">{p.title}</h1>}
                    <div className="lib-actions" onKeyDown={onKeyDown}>
                        {p.actions?.slice(0, 3).map((a) => {
                            const Icon = LIBRARY[a.icon];

                            return (
                                <button key={a.label} data-nav onClick={a.run}>
                                    <Icon aria-hidden />
                                    {a.label}
                                </button>
                            );
                        })}
                    </div>
                    {p.header}
                </header>
            </div>
        </main>
    );
}
