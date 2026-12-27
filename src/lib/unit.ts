import { screenSize } from './screen';

/**
 * One pixel of the original's 1366 x 768 layout. Set from here because browsers round
 * small viewport-based lengths, which would shrink everything built from it.
 */
export const unit = () => Math.min(screenSize.height / 768, screenSize.width / 1024);

const measure = () => document.documentElement.style.setProperty('--u', `${unit()}px`);
measure();
window.addEventListener('resize', measure);

/** A length in those pixels, for styles written from code. */
export const u = (n: number) => `calc(${n.toFixed(2)} * var(--u))`;
