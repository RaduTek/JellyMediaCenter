import { useState } from 'react';
import { hasFullScreenNotice, showFullScreenNotice } from '../lib/fullScreenNotice';
import { App } from './App';
import { FullScreenNotice } from './FullScreenNotice';
import { Opening } from './Opening';

/** On phones the app first asks how it should be shown. Only then does it open. */
export function Root() {
    const [asking, setAsking] = useState(() => hasFullScreenNotice && showFullScreenNotice.get());

    if (asking) {
        return <FullScreenNotice onDone={() => setAsking(false)} />;
    }

    // The opening comes first, so that it sees keys and clicks before the app does.
    return (
        <>
            <div className="titlebar-drag" aria-hidden />
            <Opening />
            <App />
        </>
    );
}
