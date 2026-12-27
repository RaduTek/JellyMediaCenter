/** The interface sounds of Windows Media Center, at their original volume. */
const FILES = {
    move: 'focus',
    select: 'select',
    back: 'miniselect',
    error: 'error',
    intro: 'intro',
};

type Name = keyof typeof FILES;

export const soundsOn = () => localStorage.getItem('jmc.sounds') !== 'off';

export const setSounds = (on: boolean) => localStorage.setItem('jmc.sounds', on ? 'on' : 'off');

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

if (soundsOn()) {
    for (const name of ['move', 'select', 'back', 'error'] as const) {
        load(name).catch(() => {});
    }
}

export async function sound(name: Name) {
    // Browsers stay silent until the first key press or click.
    if (!soundsOn() || navigator.userActivation?.hasBeenActive === false) {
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
