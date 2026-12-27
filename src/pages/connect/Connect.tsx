import { useState } from 'react';
import { setSession } from '../../api/session';
import { Session } from '../../api/types';
import { Orb } from '../../icons';
import { launchNext } from '../../lib/entrance';
import { cameBack, go, restart, useRoute } from '../../lib/router';
import { Address } from './Address';
import { Password } from './Password';
import { QuickConnect } from './QuickConnect';
import { Server } from './types';

/**
 * The way to a Jellyfin server, laid out like the first run pages of the original (FR.Common.xml):
 * its address, then a code to approve elsewhere, or a name and a password.
 */
export function Connect() {
    const [, step] = useRoute();
    const [found, setFound] = useState<Server | null>(null);

    const onFound = (server: Server) => {
        setFound(server);
        go('connect', 'code');
    };

    const onSignedIn = (session: Session) => {
        launchNext();
        setSession(session);
        restart();
    };

    const page = () => {
        // The server is not known any more after a reload.
        if (!found || !step) {
            return <Address onFound={onFound} />;
        }

        if (step === 'password') {
            return <Password found={found} onSignedIn={onSignedIn} />;
        }

        return <QuickConnect found={found} onSignedIn={onSignedIn} />;
    };

    return (
        <main className={cameBack() ? 'screen wizard returned' : 'screen wizard'}>
            <div className="wizard-stage">
                <header>
                    <h1>Connect to Jellyfin</h1>
                    <div className="wizard-logo" aria-hidden>
                        <span>
                            <b>Jelly</b> Media Center
                        </span>
                        <Orb />
                    </div>
                </header>
                {page()}
            </div>
        </main>
    );
}
