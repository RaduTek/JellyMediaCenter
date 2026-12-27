import { useLayoutEffect, useRef, useState } from 'react';
import { LIBRARY } from '../../icons';
import { playTracks } from '../../lib/keyframes';
import { still } from '../../lib/motion';
import { cameBack } from '../../lib/router';
import {
    ACTIONS_ENTER,
    ACTIONS_RETURN,
    TABS_ENTER,
    TABS_RETURN,
    TITLE_ENTER,
    TITLE_RETURN,
} from './arrival';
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
    const [mode] = useState<'enter' | 'return'>(() => (cameBack() ? 'return' : 'enter'));
    const head = useRef<HTMLElement>(null);
    const titleRef = useRef<HTMLHeadingElement>(null);
    const actionsRef = useRef<HTMLDivElement>(null);
    const animations = useRef<Animation[]>([]);
    const done = useRef({ title: false, actions: false, tabs: false });

    const hasTitle = !!p.title;
    const hasActions = !!p.actions?.length;
    const hasHeader = !!p.header;

    useLayoutEffect(() => {
        if (still()) {
            return;
        }

        const entering = mode === 'enter';

        if (titleRef.current && !done.current.title) {
            done.current.title = true;
            const tracks = entering ? TITLE_ENTER : TITLE_RETURN;
            animations.current.push(playTracks(titleRef.current, tracks, 0, 'backwards'));
        }

        if (actionsRef.current && hasActions && !done.current.actions) {
            done.current.actions = true;
            const tracks = entering ? ACTIONS_ENTER : ACTIONS_RETURN;
            animations.current.push(playTracks(actionsRef.current, tracks, 0, 'backwards'));
        }

        const tabs = head.current?.querySelector('.lib-tabs');

        if (tabs && !done.current.tabs) {
            done.current.tabs = true;
            const tracks = entering ? TABS_ENTER : TABS_RETURN;
            animations.current.push(playTracks(tabs, tracks, 0, 'backwards'));
        }
    }, [mode, hasTitle, hasActions, hasHeader]);

    useLayoutEffect(() => {
        const running = animations.current;

        return () => running.forEach((a) => a.cancel());
    }, []);

    const onHeadFocus = () => {
        animations.current.forEach((a) => a.finish());
    };

    return (
        <main className="screen lib">
            <div className="lib-stage">
                {p.children}
                <header className="lib-head" ref={head} onFocus={onHeadFocus}>
                    {p.title && (
                        <h1 className="lib-title" ref={titleRef}>
                            {p.title}
                        </h1>
                    )}
                    <div className="lib-actions" ref={actionsRef} onKeyDown={onKeyDown}>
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
