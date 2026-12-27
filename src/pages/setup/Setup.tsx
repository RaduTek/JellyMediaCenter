import { DEMO_SESSION } from '../../api/demo/types';
import { setSession } from '../../api/session';
import { SETUP } from '../../icons';
import { launchNext } from '../../lib/entrance';
import { go, restart } from '../../lib/router';
import { SetupChoice } from './SetupChoice';

const CONNECT = 'Use your own Jellyfin server. You will need its address and an account on it.';

const DEMO =
    'Look around with a sample library of music, pictures and videos, without a server. ' +
    'They are streamed from Wikimedia Commons.';

function startDemo() {
    launchNext();
    setSession(DEMO_SESSION);
    restart();
}

/** How to go on from the welcome page, after the original's FR.ChooseSetup.mcml. */
export function Setup() {
    return (
        <main className="screen setup">
            <div className="onboarding-stage">
                <h1>welcome</h1>
                <div className="setup-choices">
                    <SetupChoice
                        id="connect"
                        Icon={SETUP.connect}
                        title="Connect to Jellyfin"
                        text={CONNECT}
                        first
                        onChoose={() => go('connect')}
                    />
                    <SetupChoice
                        id="demo"
                        Icon={SETUP.demo}
                        title="Demo Mode"
                        text={DEMO}
                        onChoose={startDemo}
                    />
                </div>
            </div>
        </main>
    );
}
