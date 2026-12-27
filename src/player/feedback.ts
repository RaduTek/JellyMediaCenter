import { useSyncExternalStore } from 'react';
import { Item } from '../api/types';
import { Act, player } from './Player';

/** The signs of the original's PlayStateView.mcml. */
export type Sign = 'play' | 'pause' | Act;

/** Its FadeTimeout, and the HideTimeOut of Audio.AddToQueue.xml. */
const STAYS = 3000;
const ADD_STAYS = 6000;

let sign: Sign | null = null;
/** What the play sign was last shown for; nothing after a pause. */
let announced: Item | null = null;
let resting = false;
let acts = player.state.acts;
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
    const stays = next === 'add' ? ADD_STAYS : STAYS;
    clearTimeout(timer);

    timer = window.setTimeout(() => {
        timer = 0;
        show(isPaused() ? 'pause' : null);
    }, stays);

    show(next);
}

function clear() {
    clearTimeout(timer);
    timer = 0;
    show(null);
}

function update() {
    const { item, paused, ended, loading, error, act } = player.state;

    if (!item || error || ended) {
        announced = null;
        resting = false;
        acts = player.state.acts;
        clear();

        return;
    }

    if (acts !== player.state.acts) {
        acts = player.state.acts;
        flash(act!);
    }

    if (isPaused()) {
        // What is done while it was paused already shows its own sign first.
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

    // After a skip or an addition, that sign says enough.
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
