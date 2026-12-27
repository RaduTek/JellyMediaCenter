import { clamp } from './math';
import { unit } from './unit';

/** How large the mouse and touch controls are, in percent of the original. */
export const CONTROLS = { min: 100, max: 200, step: 25 };

const KEY = 'jmc.controls';
const root = document.documentElement;

export function controlsSize() {
    const kept = Number(localStorage.getItem(KEY));

    return clamp(kept || CONTROLS.min, CONTROLS.min, CONTROLS.max);
}

const apply = () => root.style.setProperty('--controls', String(controlsSize() / 100));

export function setControlsSize(percent: number) {
    localStorage.setItem(KEY, String(percent));
    apply();
}

apply();

/** Height of the bar at the bottom of the screen at its original size, with the space below. */
const BAR = 52;

/** How much higher than the original's the bar reaches, in CSS pixels. */
let lift = 0;

export const controlsLift = () => lift;

/** Keeps "--controls-lift" up to date, so that others can stay clear of an enlarged bar. */
export function watchControls(bar: HTMLElement) {
    const measure = () => {
        const { bottom } = getComputedStyle(bar);
        const height = bar.offsetHeight + parseFloat(bottom);
        lift = Math.max(0, height - BAR * unit());
        root.style.setProperty('--controls-lift', `${lift}px`);
    };

    const watch = new ResizeObserver(measure);
    watch.observe(bar);

    return () => watch.disconnect();
}
