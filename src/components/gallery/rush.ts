import { lerp, mod } from '../../lib/math';
import { u } from '../../lib/unit';
import { FastRun } from './fastRun';

/** Milliseconds until the wall has its full speed, and the steps this is made of. */
const START = 1500;
const STEPS = 30;

/** Its speed at first, in pixels of the original per second, and how soon it picks up. */
const SLOWEST = 600;
const PICK_UP = 3;

/** How far the wall has come after this many seconds. */
function travelled(seconds: number) {
    const missing = (FastRun.PACE - SLOWEST) / PICK_UP;

    return FastRun.PACE * seconds - missing * (1 - Math.exp(-PICK_UP * seconds));
}

const wallAt = (at: number, offset?: number): Keyframe => ({
    transform: `translate3d(${u(-at)}, 0, 0)`,
    offset,
});

/** Speeding up. Where the wall gets to the end of the loop, it skips back to the beginning. */
function startOf({ from, low, period, dir }: FastRun) {
    const high = low + period;
    const frames: Keyframe[] = [];
    let last = low + mod(from - low, period);
    let lastOffset = 0;

    frames.push(wallAt(last, 0));

    for (let step = 1; step <= STEPS; step++) {
        const offset = step / STEPS;
        const way = travelled((offset * START) / 1000);
        const at = low + mod(from + dir * way - low, period);
        const skips = dir > 0 ? at < last : at > last;

        if (skips) {
            const end = dir > 0 ? high : low;
            const begin = dir > 0 ? low : high;
            const before = Math.abs(end - last);
            const after = Math.abs(at - begin);
            const between = lerp(lastOffset, offset, before / (before + after));

            frames.push(wallAt(end, between), wallAt(begin, between));
        }

        frames.push(wallAt(at, offset));
        last = at;
        lastOffset = offset;
    }

    return { frames, end: last };
}

/**
 * Has the wall rush past until the animations are cancelled. The browser runs them without the
 * page having to do anything for it, which would take half of a processor otherwise.
 */
export function rush(track: HTMLElement, run: FastRun) {
    const { low, period, dir } = run;
    const { frames, end } = startOf(run);
    const begin = dir > 0 ? low : low + period;
    const finish = dir > 0 ? low + period : low;

    const start = track.animate(frames, { duration: START, fill: 'forwards' });

    const loop = track.animate([wallAt(begin), wallAt(finish)], {
        delay: START,
        duration: (period / FastRun.PACE) * 1000,
        iterationStart: Math.abs(end - begin) / period,
        iterations: Infinity,
    });

    return [start, loop];
}
