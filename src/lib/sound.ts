import { createFlag } from './flag';
import { tick } from './haptics';

/** The interface sounds of Windows Media Center, at their original volume. */
const FILES = {
    move: 'focus',
    select: 'select',
    back: 'miniselect',
    error: 'error',
    intro: 'intro',
};

type Name = keyof typeof FILES;

export const menuSounds = createFlag('jmc.sounds', true);

let ctx: AudioContext | null = null;

const loaded = new Map<Name, Promise<AudioBuffer>>();

function load(name: Name) {
    let sample = loaded.get(name);

    if (!sample) {
        sample = fetch(`./wmc/sounds/${FILES[name]}.wav`)
            .then((r) => r.arrayBuffer())
            // Unlike an AudioContext this one may be used before the first key press or click.
            .then((data) => new OfflineAudioContext(2, 1, 44100).decodeAudioData(data));

        sample.catch(() => loaded.delete(name));
        loaded.set(name, sample);
    }

    return sample;
}

if (menuSounds.get()) {
    for (const name of ['move', 'select', 'back', 'error'] as const) {
        load(name).catch(() => {});
    }
}

/** "felt" is off where the device gives its own feedback. */
export async function sound(name: Name, felt = true) {
    // Can be felt with the sounds turned off, too.
    if (felt && (name === 'move' || name === 'select')) {
        tick();
    }

    // Browsers stay silent until the first key press or click.
    if (!menuSounds.get() || navigator.userActivation?.hasBeenActive === false) {
        return;
    }

    const asked = performance.now();

    try {
        ctx ??= new AudioContext();

        if (ctx.state !== 'running') {
            await ctx.resume();
        }

        const buffer = await load(name);

        // Still loading when it was needed: better none than a late one.
        if (name !== 'intro' && performance.now() - asked > 250) {
            return;
        }

        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(ctx.destination);
        source.start();
    } catch {
        // no audio device, or the file is missing: stay silent
    }
}

/** Has the intro ready, so that it starts together with its picture. */
export async function loadIntro() {
    if (menuSounds.get()) {
        await load('intro');
    }
}

/** Past this delay the intro would no longer match its picture. */
const INTRO_LATE = 400;
const INTRO_FADE = 0.5;

/**
 * Plays the intro of the app where the browser allows sound before the first key press or click,
 * which it mostly does for installed apps and sites that are used a lot. Returns what fades it out.
 */
export function playIntro() {
    let volume: GainNode | null = null;
    let stopped = false;

    const start = async () => {
        if (!menuSounds.get()) {
            return;
        }

        const asked = performance.now();
        ctx ??= new AudioContext();

        if (ctx.state !== 'running') {
            // While sound is not allowed, this waits for the first key press or click.
            await ctx.resume();
        }

        const buffer = await load('intro');

        if (stopped || performance.now() - asked > INTRO_LATE) {
            return;
        }

        const source = ctx.createBufferSource();
        volume = ctx.createGain();
        source.buffer = buffer;
        source.connect(volume).connect(ctx.destination);
        source.start();
    };

    // No audio device, or the file is missing: stay silent.
    start().catch(() => {});

    return () => {
        stopped = true;

        if (volume && ctx) {
            volume.gain.setValueAtTime(1, ctx.currentTime);
            volume.gain.linearRampToValueAtTime(0, ctx.currentTime + INTRO_FADE);
        }
    };
}
