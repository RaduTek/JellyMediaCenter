import { useEffect, useState } from 'react';
import { CheckBox } from '../../components/check-box/CheckBox';
import { Reading } from '../../components/reading/Reading';
import { autoplayAllowed } from '../../lib/autoplay';
import { showAutoplayNotice } from '../../lib/askForAutoplay';
import { useFlag } from '../../lib/flag';

const ALLOWED = 'Autoplay was allowed when the app opened. There is nothing to do.';
const BLOCKED = 'Autoplay was blocked when the app opened.';

export function Autoplay() {
    const notice = useFlag(showAutoplayNotice);
    const [state, setState] = useState('');

    useEffect(() => {
        void autoplayAllowed().then((allowed) => setState(allowed ? ALLOWED : BLOCKED));
    }, []);

    return (
        <>
            <Reading label="Intro sound and autoplay">
                <p className="help-state" role="status">
                    {state}
                </p>
                <p>
                    Browsers keep a page from making sound until a key is pressed or the page is
                    clicked. The intro comes before that, so it is silent unless autoplay is allowed
                    for this site.
                </p>
                <h3>Install the app</h3>
                <p>
                    Installed apps can usually play sound right away. Where the browser offers it,
                    choose Install or Add to Home screen in its menu.
                </p>
                <h3>Chrome</h3>
                <p>
                    Select the icon to the left of the address, then Site settings. Set Sound to
                    Allow, even if it says that it is allowed automatically.
                </p>
                <h3>Edge</h3>
                <p>
                    Select the icon to the left of the address, then the permissions for this site.
                    Set Media autoplay to Allow.
                </p>
                <h3>Firefox</h3>
                <p>
                    Select the autoplay icon beside the address, and choose Allow Audio and Video.
                </p>
                <h3>Safari on a Mac</h3>
                <p>
                    Open Safari, Settings, Websites, Auto-Play, and choose Allow All Auto-Play for
                    this site.
                </p>
                <p>Then reload the page. The names may differ between versions.</p>
            </Reading>
            <CheckBox
                label="Tell me when autoplay is blocked"
                on={notice}
                onChange={showAutoplayNotice.set}
            />
        </>
    );
}
