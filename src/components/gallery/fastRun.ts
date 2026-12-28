import { Item } from '../../api/types';
import { mod } from '../../lib/math';

/**
 * The original's "turbo scroll": after holding left or right for a while the wall rushes past in
 * the background, while single items far apart from each other come to the front.
 */

/** How long the key has to be held for it, in milliseconds. */
export const HOLD = 3000;

/** Milliseconds that each item stays in front. */
export const STAY = 1000;

/** Items from one that is shown to the next. Small libraries take ten jumps to go round. */
const JUMP = 50;
const JUMPS_AROUND = 10;

/** How much of the wall keeps coming round, in pixels of the original. */
const STRETCH = 5000;

/** Columns to spare on the left of the screen. */
const SPARE = 4;

/** The wall as it is when the run starts. Lengths are in pixels of the original. */
interface Wall {
    /** The first column in view. */
    front: number;
    /** Where the wall is, which may be between two columns. */
    at: number;
    /** From the first column to the left and to the right edge of the screen. */
    left: number;
    room: number;
    pitch: number;
    /** Columns in all. */
    count: number;
    /** Where a column stands. */
    x: (column: number) => number;
}

/**
 * The same columns come round again and again: they are too fast to tell, and their pictures are
 * loaded already. All of them are in the DOM from the start, followed by a copy of the first ones,
 * so that the wall can run in a loop without anything being rendered (see rush.ts).
 */
export class FastRun {
    /** Speed of the wall, in pixels of the original per second. */
    static readonly PACE = 2800;
    /** The way it takes to come to a halt, in the same pixels. */
    static readonly BRAKING = 1000;

    index: number;
    /** Where the wall is at the start. */
    readonly from: number;
    /** The loop goes from here as far as the period. */
    readonly low: number;
    readonly period: number;
    /** The places on the wall to fill. */
    readonly places: number[];
    private readonly jump: number;
    private readonly first: number;
    private readonly span: number;
    private readonly x: Wall['x'];

    constructor(
        private readonly items: Item[],
        index: number,
        readonly dir: 1 | -1,
        wall: Wall,
    ) {
        this.jump = Math.min(JUMP, Math.ceil(items.length / JUMPS_AROUND));
        this.index = index;
        this.index = this.next;

        const ahead = Math.ceil(wall.room / wall.pitch) + 2;
        const behind = Math.ceil(wall.left / wall.pitch) + 1;
        const wanted = Math.max(ahead + SPARE, Math.ceil(STRETCH / wall.pitch));
        this.span = Math.min(wanted, wall.count);

        // Those in view, and behind them the ones that have just gone by.
        this.first = dir > 0 ? wall.front + ahead - this.span : wall.front - SPARE;
        this.x = wall.x;
        this.from = wall.at;
        this.low = wall.x(this.first) + wall.left;
        this.period = wall.x(this.first + this.span) - wall.x(this.first);

        const length = this.span + ahead + behind;
        this.places = Array.from({ length }, (_, i) => this.first + i);
    }

    get next() {
        return mod(this.index + this.dir * this.jump, this.items.length);
    }

    /** The column to show at a place on the wall. */
    column(place: number) {
        return this.first + mod(place - this.first, this.span);
    }

    /** Where that place is. */
    placeX(place: number) {
        const rounds = Math.floor((place - this.first) / this.span);

        return this.x(this.column(place)) + rounds * this.period;
    }

    /** It is the next item's turn. */
    advance() {
        this.index = this.next;
    }
}
