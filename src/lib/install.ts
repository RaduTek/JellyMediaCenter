/** What Chrome and its relatives offer for installing the page. Not in TypeScript's own types. */
interface InstallPromptEvent extends Event {
    prompt(): Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const INSTALLED = ['standalone', 'fullscreen', 'minimal-ui']
    .map((mode) => `(display-mode: ${mode})`)
    .join(', ');

/** Only Safari's engine on iPhones and iPads has this property. */
const onApple = 'standalone' in navigator;

const fromAppleHome = onApple && navigator.standalone === true;

/** Runs as an app of its own. Asked once, because full screen in a tab looks the same later. */
export const isInstalled = fromAppleHome || matchMedia(INSTALLED).matches;

/** Other browsers only install pages that came over https; Safari takes any. */
export const canInstall = !isInstalled && (onApple || isSecureContext);

/** How to install it by hand, where the browser has no prompt for it. */
export const INSTALL_BY_HAND = onApple
    ? 'Open the Share menu of your browser and choose Add to Home Screen.'
    : 'Open the menu of your browser and choose Install or Add to Home screen.';

let offer: InstallPromptEvent | null = null;

// It comes at any time after the page has loaded, and has to be kept until it is needed.
window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    offer = e as InstallPromptEvent;
});

/** Shows the prompt of the browser. "unavailable" when it has none, at least not yet. */
export async function install() {
    if (!offer) {
        return 'unavailable';
    }

    // Each offer can only be used once.
    const current = offer;
    offer = null;
    await current.prompt();
    const { outcome } = await current.userChoice;

    return outcome;
}
