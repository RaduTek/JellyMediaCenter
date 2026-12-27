import { FocusEvent, KeyboardEvent, ReactNode, useRef } from 'react';
import { sound } from '../../lib/sound';

/** Commands on the left and a list, or whatever else they are about, next to them. */
export function ListPage(p: { title: string; commands: ReactNode; children: ReactNode }) {
    const used = useRef<HTMLElement | null>(null);

    const remember = (e: FocusEvent<HTMLElement>) => {
        used.current = e.target;
    };

    /** Left returns to the command used last, however far down the list that was. */
    const leave = (e: KeyboardEvent<HTMLElement>) => {
        const from = e.target as HTMLElement;
        const first = from.parentElement?.querySelector('[data-nav]') === from;
        const typing = from instanceof HTMLInputElement;
        const command = used.current;

        if (e.key !== 'ArrowLeft' || typing || !first || !command?.isConnected) {
            return;
        }

        e.preventDefault();
        command.focus({ preventScroll: true });
        void sound('move');
    };

    return (
        <main className="screen list-page">
            <div className="list-page-area">
                <h1>{p.title}</h1>
                <div className="list-page-commands" onFocus={remember}>
                    {p.commands}
                </div>
                <div className="list-page-content" onKeyDown={leave}>
                    {p.children}
                </div>
            </div>
        </main>
    );
}
