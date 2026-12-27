import { createFlag } from './flag';

/** Somebody has been signed in on this browser before, and needs no introduction any more. */
export const welcomed = createFlag('jmc.welcomed', false);

export type OnboardingPage = 'welcome' | 'setup' | 'connect';

const PAGES: string[] = ['welcome', 'setup', 'connect'] satisfies OnboardingPage[];

export const isOnboarding = (route: string[]) => PAGES.includes(route[0]);

/** What is shown at an address while nobody is signed in. The help is there for everybody. */
export function onboardingPage(route: string[]): OnboardingPage | 'help' {
    if (route[0] === 'help') {
        return 'help';
    }

    if (isOnboarding(route)) {
        return route[0] as OnboardingPage;
    }

    return welcomed.get() ? 'setup' : 'welcome';
}
