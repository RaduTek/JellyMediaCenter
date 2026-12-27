import { Item } from '../../api/types';
import { mod } from '../../lib/math';

/**
 * The original's "turbo scroll": after holding left or right for a while the wall rushes past in
 * the background, while single items far apart from each other come to the front.
 */

/** How long the key has to be held for it, in milliseconds. */
export const HOLD = 4000;

/** Items from one that is shown to the next. Small libraries take ten jumps to go round. */
const JUMP = 50;
const JUMPS_AROUND = 10;

/** Seconds that each of them stays. */
const STAY = 1;

/** Columns that keep coming round behind it. */
const COLUMNS = 40;

export class FastRun {
    /** Speed of the wall, in pixels of the original per second. */
    static readonly PACE = 2800;
    /** The way it takes to come to a halt, in the same pixels. */
    static readonly BRAKING = 1000;

    index: number;
    pace = 600;
    private shownFor = 0;
    private readonly jump: number;
    private readonly first: number;
    private readonly span: number;

    constructor(
        private readonly items: Item[],
        from: number,
        readonly dir: 1 | -1,
        /** The first column in view, how many there are up to the right edge, and in all. */
        wall: { front: number; ahead: number; count: number },
    ) {
        this.jump = Math.min(JUMP, Math.ceil(items.length / JUMPS_AROUND));
        this.index = from;
        this.index = this.next;
        this.span = Math.min(COLUMNS, wall.count);
        // Those in view, and behind them the ones that have just gone by.
        this.first = dir > 0 ? wall.front + wall.ahead - this.span : wall.front - 4;
    }

    get next() {
        return mod(this.index + this.dir * this.jump, this.items.length);
    }

    /**
     * The column to show at a place on the wall. The same ones come round again and again: they are
     * too fast to tell, and their pictures are loaded already. Asking the server for everything
     * that goes by would be some seventy pictures per second.
     */
    column(c: number) {
        return this.first + mod(c - this.first, this.span);
    }

    /** Let time pass, in seconds. Tells whether it is the next item's turn. */
    advance(dt: number) {
        this.pace += (FastRun.PACE - this.pace) * Math.min(1, dt * 3);
        this.shownFor += dt;

        if (this.shownFor < STAY) {
            return false;
        }

        this.shownFor -= STAY;
        this.index = this.next;

        return true;
    }
}
