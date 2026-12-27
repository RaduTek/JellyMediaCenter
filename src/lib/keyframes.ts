import { u } from './unit';

/**
 * Keyframe animations with the timing curves of Windows Media Center, which CSS does not have. The
 * formulas are those of its Microsoft.MediaCenter.UI.dll.
 */
type Curve = (from: number, to: number, t: number) => number;

const linear: Curve = (from, to, t) => from + (to - from) * t;

/** How far a curve that keeps getting steeper has come. */
const rise = (weight: number, t: number) => {
    const base = 10 * weight;

    return (base ** t - 1) / (base - 1);
};

/** Starts slowly. */
export const exp =
    (weight = 1): Curve =>
    (from, to, t) =>
        linear(from, to, rise(weight, t));

/** Ends slowly. */
export const log =
    (weight = 1): Curve =>
    (from, to, t) =>
        linear(from, to, 1 - rise(weight, 1 - t));

/** Starts and ends slowly. */
export const sCurve =
    (weight = 1): Curve =>
    (from, to, t) => {
        const eased = t < 0.5 ? rise(weight, 2 * t) / 2 : 1 - rise(weight, 2 - 2 * t) / 2;

        return linear(from, to, eased);
    };

/** Even until "handle", a part of the time, and slowing down from there. */
export const easeIn =
    (weight: number, handle: number): Curve =>
    (from, to, t) => {
        // The two parts meet where the first is as fast as the second is when it begins.
        const start = (1 - rise(weight, 0.99)) * handle;
        const crossover = linear(from, to, start / (0.01 * (1 - handle) + start));

        if (t < handle) {
            return linear(from, crossover, t / handle);
        }

        return log(weight)(crossover, to, (t - handle) / (1 - handle));
    };

/** A time in seconds, the value at that time and the curve that leads on to the next one. */
export type Stop<Value> = [time: number, value: Value, curve?: Curve];

type Pair = [number, number];

export interface Tracks {
    opacity?: Stop<number>[];
    /** The same in both directions, or across and down. */
    scale?: Stop<number | Pair>[];
    /** In degrees. */
    rotate?: Stop<number>[];
    /** In pixels of the original. */
    position?: Stop<Pair>[];
}

const pair = (value: number | Pair): Pair => (typeof value === 'number' ? [value, value] : value);

function valueAt(stops: Stop<number | Pair>[], time: number): Pair {
    const next = stops.findIndex(([at]) => at > time);

    if (next === 0) {
        return pair(stops[0][1]);
    }

    if (next < 0) {
        return pair(stops[stops.length - 1][1]);
    }

    const [start, value, curve = linear] = stops[next - 1];
    const [end, target] = stops[next];
    const from = pair(value);
    const to = pair(target);
    const t = (time - start) / (end - start);

    return [curve(from[0], to[0], t), curve(from[1], to[1], t)];
}

/** Close enough together for the straight lines between them not to show. */
const STEP = 1 / 30;

/**
 * Runs on "translate", "rotate" and "scale", which leave the element's own transform alone. With a
 * "fill" of "both" the last values stay; with "backwards" the element's own styles return.
 */
export function playTracks(element: Element, tracks: Tracks, delay = 0, fill: FillMode = 'both') {
    const all = Object.values(tracks) as Stop<number | Pair>[][];
    const length = Math.max(...all.map((stops) => stops[stops.length - 1][0]));
    const count = Math.ceil(length / STEP);
    const frames: Keyframe[] = [];

    for (let i = 0; i <= count; i++) {
        const time = (i / count) * length;
        const frame: Keyframe = {};

        if (tracks.opacity) {
            frame.opacity = valueAt(tracks.opacity, time)[0];
        }

        if (tracks.scale) {
            frame.scale = valueAt(tracks.scale, time).join(' ');
        }

        if (tracks.rotate) {
            frame.rotate = `${valueAt(tracks.rotate, time)[0]}deg`;
        }

        if (tracks.position) {
            const [x, y] = valueAt(tracks.position, time);
            frame.translate = `${u(x)} ${u(y)}`;
        }

        frames.push(frame);
    }

    return element.animate(frames, {
        duration: length * 1000,
        delay: delay * 1000,
        fill,
    });
}
