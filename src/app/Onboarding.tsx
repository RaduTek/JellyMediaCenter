import { Dialog } from '../components/dialog/Dialog';
import { FullScreenKey } from '../components/overlay/FullScreenKey';
import { TopBalls } from '../components/overlay/TopBalls';
import { Defs } from '../icons';
import { useDialog } from '../lib/dialog';
import { OnboardingPage, onboardingPage } from '../lib/onboarding';
import { useRoute } from '../lib/router';
import { Connect } from '../pages/connect/Connect';
import { Help } from '../pages/help/Help';
import { Setup } from '../pages/setup/Setup';
import { Welcome } from '../pages/welcome/Welcome';
import { Backdrop } from './Backdrop';

const PAGES: Record<OnboardingPage, React.ComponentType> = {
    welcome: Welcome,
    setup: Setup,
    connect: Connect,
};

/** What the app shows while nobody is signed in. */
export function Onboarding() {
    const route = useRoute();
    const dialog = useDialog();
    const asking = !!dialog && !dialog.closing;
    const name = onboardingPage(route);
    const help = name === 'help';
    const floor = name === 'welcome' || name === 'setup';
    const Page = help ? null : PAGES[name];
    const classes = ['app onboarding', dialog && 'with-front', asking && 'receded asking'];

    return (
        <div className={classes.filter(Boolean).join(' ')}>
            <Defs aria-hidden />
            <Backdrop />
            {floor && <div className="onboarding-floor" />}
            <div className="base" inert={asking}>
                {Page ? <Page /> : <Help key={route[1]} topic={route[1]} />}
            </div>
            <Dialog />
            <TopBalls asking={asking} noStart={!help} />
            <FullScreenKey />
        </div>
    );
}
