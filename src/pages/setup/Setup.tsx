import { SETUP } from '../../icons';
import { go } from '../../lib/router';
import { sound } from '../../lib/sound';
import { SetupChoice } from './SetupChoice';

const CONNECT = 'Use your own Jellyfin server. You will need its address and an account on it.';

const DEMO = 'Look around with a sample library, without a server. This is not available yet.';

/** How to go on from the welcome page, after the original's FR.ChooseSetup.mcml. */
export function Setup() {
    // Will open the app with a library of its own. The click is not to sound as if it did.
    const onDemo = (e: React.MouseEvent) => {
        e.preventDefault();
        void sound('error');
    };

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
                        unavailable
                        onChoose={onDemo}
                    />
                </div>
            </div>
        </main>
    );
}
