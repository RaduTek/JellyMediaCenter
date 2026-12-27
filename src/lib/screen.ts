/** Shapes the app can be held to; "full" uses the whole window. */
export type Aspect = 'full' | '16:9' | '4:3';

const RATIOS: Record<Aspect, number | null> = {
    full: null,
    '16:9': 16 / 9,
    '4:3': 4 / 3,
};

const KEY = 'jmc.aspect';
const root = document.documentElement;

export function aspect(): Aspect {
    const kept = localStorage.getItem(KEY);

    return kept && kept in RATIOS ? (kept as Aspect) : 'full';
}

/**
 * The part of the window the app uses, in CSS pixels. Stylesheets know it as "--screen-width" and
 * "--screen-height", to be used instead of "vw" and "vh".
 */
export const screenSize = { width: 0, height: 0 };

function measure() {
    const shape = aspect();
    const ratio = RATIOS[shape];
    root.dataset.aspect = shape;
    screenSize.width = innerWidth;
    screenSize.height = innerHeight;

    if (ratio) {
        screenSize.width = Math.min(innerWidth, Math.round(innerHeight * ratio));
        screenSize.height = Math.min(innerHeight, Math.round(innerWidth / ratio));
    }

    root.style.setProperty('--screen-width', `${screenSize.width}px`);
    root.style.setProperty('--screen-height', `${screenSize.height}px`);
}

measure();
window.addEventListener('resize', measure);

export function setAspect(next: Aspect) {
    localStorage.setItem(KEY, next);
    // Everything that depends on the size already follows the window.
    window.dispatchEvent(new Event('resize'));
}
