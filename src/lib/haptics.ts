import { createFlag } from './flag';
import { clamp } from './math';

/**
 * Browsers on a computer accept vibrations without having anything that could vibrate, so a touch
 * screen is asked for as well. iPhones do not offer it to web pages.
 */
export const canVibrate = 'vibrate' in navigator && matchMedia('(any-pointer: coarse)').matches;

/** On from the start: without anything that can vibrate, `tick` does nothing. */
export const menuHaptics = createFlag('jmc.haptics', true);

export const STRENGTH = { min: 1, max: 5, step: 1 };

/**
 * Milliseconds for each strength. Web pages can only choose how long a motor runs, and a longer
 * click feels stronger.
 */
const TICKS = [5, 8, 12, 20, 32];

const KEY = 'jmc.hapticsStrength';
const NORMAL = 3;

export function hapticsStrength() {
    const kept = Number(localStorage.getItem(KEY));

    return clamp(kept || NORMAL, STRENGTH.min, STRENGTH.max);
}

export const setHapticsStrength = (strength: number) => localStorage.setItem(KEY, String(strength));

/**
 * The motors of a controller, which take a strength from 0 to 1 and tell whether they were used.
 */
type Motor = (strength: number) => boolean;

let motor: Motor | null = null;

export function setMotor(next: Motor | null) {
    motor = next;
}

/** Whether there is anything here that can be felt. */
export const hasHaptics = () => canVibrate || !!motor;

/** A single light click. */
export function tick() {
    if (!menuHaptics.get() || motor?.(hapticsStrength() / STRENGTH.max)) {
        return;
    }

    // Browsers refuse it until the first key press or tap.
    if (canVibrate && navigator.userActivation?.hasBeenActive !== false) {
        navigator.vibrate(TICKS[hapticsStrength() - 1]);
    }
}
