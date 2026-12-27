import { useSyncExternalStore } from 'react';
import { Item } from '../api/types';
import { player, Skip } from './Player';

/** The signs of the original's PlayStateView.mcml. */
export type Sign = 'play' | 'pause' | Skip;

/** Its FadeTimeout. */
const STAYS = 3000;

let sign: Sign | null = null;
/** What the play sign was last shown for; nothing after a pause. */
let announced: Item | null = null;
let resting = false;
let skips = player.state.skips;
let timer = 0;
const listeners = new Set<() => void>();

function show(next: Sign | null) {
    if (next === sign) {
        return;
    }

    sign = next;
    listeners.forEach((l) => l());
}

const isPaused = () => {
    const { item, paused, loading, error } = player.state;

    // Songs also pause for a moment when they end and while the next one is fetched.
    return !!item && paused && !loading && !error && !player.el.ended;
};

/** Shows a sign for a while, then whether it is paused. */
function flash(next: Sign) {
    clearTimeout(timer);

    timer = window.setTimeout(() => {
        timer = 0;
        show(isPaused() ? 'pause' : null);
    }, STAYS);

    show(next);
}

function clear() {
    clearTimeout(timer);
    timer = 0;
    show(null);
}

function update() {
    const { item, paused, loading, error, skipped } = player.state;

    if (!item || error) {
        announced = null;
        resting = false;
        skips = player.state.skips;
        clear();

        return;
    }

    if (skips !== player.state.skips) {
        skips = player.state.skips;
        flash(skipped!);
    }

    if (isPaused()) {
        // A skip while it was paused already shows its own sign first.
        if (!resting || !timer) {
            clearTimeout(timer);
            timer = 0;
            show('pause');
        }

        resting = true;
        announced = null;

        return;
    }

    if (paused) {
        return;
    }

    resting = false;

    if (loading || announced === item) {
        return;
    }

    announced = item;

    // After a skip, that sign says enough.
    if (!timer || sign === 'play') {
        flash('play');
    }
}

player.subscribe(update);

function subscribe(listener: () => void) {
    listeners.add(listener);

    return () => void listeners.delete(listener);
}

const getSign = () => sign;

/** What just happened to playback, or that it is paused; null when there is nothing to say. */
export const useSign = () => useSyncExternalStore(subscribe, getSign);
