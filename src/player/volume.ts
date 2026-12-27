import { createFlag } from '../lib/flag';
import { clamp } from '../lib/math';

/** Turned off, media plays at full volume and the device alone decides how loud that is. */
export const builtInVolume = createFlag('jmc.builtInVolume', true);

/** The original counts from 0 to 50. */
export const LOUDEST = 50;

export const levelOf = (volume: number) => Math.round(volume * LOUDEST);

const KEY = 'jmc.volume';

/** From 0 to 1, as media elements count. */
export function keptVolume() {
    if (!builtInVolume.get()) {
        return 1;
    }

    return clamp(Number(localStorage.getItem(KEY) ?? 1), 0, 1);
}

/** Being fixed at full volume does not replace what was chosen before. */
export function keepVolume(volume: number) {
    if (builtInVolume.get()) {
        localStorage.setItem(KEY, String(volume));
    }
}
