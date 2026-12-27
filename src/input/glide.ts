import { clamp } from '../lib/math';

/** The stops one gesture can reach. */
export interface Range {
    low: number;
    high: number;
}

/** The firmest a glide is drawn to an end that cuts it short. */
const FIRMEST = 25;

/**
 * Position along a row of stops (menu rows, actions). Fingers and touchpads move it freely,
 * keys and mouse wheels move it by whole stops, and it always settles on a stop.
 */
export class Glide {
    pos: number;
    target: number;
    private v = 0;
    held = false;
    /** How firmly it is drawn to its target. */
    stiffness = 17;

    constructor(
        start: number,
        public count: number,
        /**
         * Runs in a circle: positions carry on past the end, where the first stop follows the last.
         */
        public loop = false,
    ) {
        this.pos = start;
        this.target = start;
    }

    get stop() {
        if (this.loop) {
            return ((Math.round(this.target) % this.count) + this.count) % this.count;
        }

        return Math.max(0, Math.min(this.count - 1, Math.round(this.target)));
    }

    get resting() {
        return !this.held && this.pos === this.target;
    }

    to(stop: number) {
        this.held = false;
        this.target = this.loop ? Math.round(stop) : Math.max(0, Math.min(this.count - 1, stop));
    }

    /** Be somewhere else at once, without travelling there. */
    jump(stop: number) {
        this.to(stop);
        this.pos = this.target;
        this.v = 0;
    }

    private get everything(): Range {
        if (this.loop) {
            return { low: -Infinity, high: Infinity };
        }

        return { low: 0, high: this.count - 1 };
    }

    /** Follow a finger. Past either end it gives, but only a little. */
    drag(pos: number, { low, high } = this.everything) {
        const give = (over: number) => 0.35 * (1 - Math.exp(-over / 0.5));
        this.held = true;

        if (pos < low) {
            this.pos = low - give(low - pos);
        } else if (pos > high) {
            this.pos = high + give(pos - high);
        } else {
            this.pos = pos;
        }

        this.target = this.pos;
        this.v = 0;
    }

    /** Let go: glide on in the direction of travel (stops per second), then settle. */
    release(velocity = 0, reach = 0.18) {
        this.held = false;
        this.v = velocity;
        this.to(Math.round(this.pos + velocity * reach));
    }

    /** Let go within a range. An end that comes too early slows it down in time. */
    releaseWithin({ low, high }: Range, velocity: number, reach: number) {
        this.release(velocity, reach);
        const stop = clamp(this.target, low, high);

        if (stop === this.target) {
            return;
        }

        this.to(stop);
        const left = Math.abs(stop - this.pos);
        const evenly = Math.abs(velocity) / Math.max(left, 0.01);
        this.stiffness = clamp(evenly, this.stiffness, FIRMEST);
        const fastest = this.stiffness * left;
        this.v = clamp(velocity, -fastest, fastest);
    }

    /** Move on at a steady pace (stops per second), without a target. */
    coast(velocity: number, dt: number) {
        this.held = false;
        this.v = velocity;
        this.pos += velocity * dt;
        this.target = this.pos;
    }

    /**
     * Come to a halt at a stop from this many stops away (negative from the left), starting at the
     * pace that slows down evenly from there.
     */
    brake(stop: number, from: number, pace: number) {
        this.to(stop);
        this.pos = this.target + from;
        this.v = -Math.sign(from) * pace;
        this.stiffness = pace / Math.abs(from);
    }

    /** Critically damped spring; matches the quarter-second feel of the original. */
    step(dt: number) {
        if (this.held) {
            return;
        }

        const w = this.stiffness;
        const x = this.pos - this.target;
        const k = (this.v + w * x) * dt;
        const decay = Math.exp(-w * dt);
        this.v = (this.v - w * k) * decay;
        this.pos = this.target + (x + k) * decay;

        if (Math.abs(this.pos - this.target) < 0.001 && Math.abs(this.v) < 0.02) {
            this.pos = this.target;
            this.v = 0;
        }
    }
}
