import { FullScreenKey } from '../components/overlay/FullScreenKey';
import { TopBalls } from '../components/overlay/TopBalls';
import { Defs } from '../icons';
import { onboardingPage } from '../lib/onboarding';
import { useRoute } from '../lib/router';
import { Connect } from '../pages/connect/Connect';
import { Setup } from '../pages/setup/Setup';
import { Welcome } from '../pages/welcome/Welcome';
import { Backdrop } from './Backdrop';

const PAGES = { welcome: Welcome, setup: Setup, connect: Connect };

/** What the app shows while nobody is signed in. */
export function Onboarding() {
    const route = useRoute();
    const page = onboardingPage(route);
    const Page = PAGES[page];

    return (
        <div className="app onboarding">
            <Defs aria-hidden />
            <Backdrop />
            {page !== 'connect' && <div className="onboarding-floor" />}
            <Page />
            <TopBalls disabled />
            <FullScreenKey />
        </div>
    );
}
