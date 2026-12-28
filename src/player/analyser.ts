import { player } from './Player';

export interface AudioFrame {
    frequency: Uint8Array;
    waveform: Uint8Array;
    sampleRate: number;
    /** Multiplier that compensates for a lowered media element volume. */
    volumeScale: number;
    active: boolean;
    /** Elapsed seconds since the previous frame, clamped for tab switches. */
    dt: number;
}

export interface AudioAnalyser {
    sample(dt: number): AudioFrame;
}

const FFT_SIZE = 4096;

let context: AudioContext | null = null;
let analyser: AnalyserNode | null = null;
let frequency: Uint8Array<ArrayBuffer> = new Uint8Array(FFT_SIZE / 2);
let waveform: Uint8Array<ArrayBuffer> = new Uint8Array(FFT_SIZE);
let initialized = false;

function resumeContext() {
    if (context && context.state === 'suspended') {
        void context.resume().catch(() => {});
    }
}

function init() {
    if (initialized) {
        return;
    }

    initialized = true;

    const AudioCtx = window.AudioContext;

    if (!AudioCtx) {
        return;
    }

    try {
        const ctx = new AudioCtx();
        const source = ctx.createMediaElementSource(player.el);
        const node = ctx.createAnalyser();
        node.fftSize = FFT_SIZE;
        node.smoothingTimeConstant = 0.45;
        node.minDecibels = -85;
        node.maxDecibels = -18;

        source.connect(node);
        node.connect(ctx.destination);

        context = ctx;
        analyser = node;
        frequency = new Uint8Array(node.frequencyBinCount);
        waveform = new Uint8Array(node.fftSize);
        waveform.fill(128);

        player.el.addEventListener('play', resumeContext);
    } catch {
        context = null;
        analyser = null;
    }
}

/**
 * Connects a shared Web Audio analyser to the media element on first use. Calling it from the
 * visualization screen guarantees it runs after a user gesture, so playback is never muted.
 */
export function acquireAnalyser(): AudioAnalyser {
    init();
    resumeContext();

    return {
        sample(dt: number): AudioFrame {
            const el = player.el;
            const active = !el.paused && !el.ended && !el.muted;

            if (active && analyser) {
                resumeContext();
                analyser.getByteFrequencyData(frequency);
                analyser.getByteTimeDomainData(waveform);
            } else {
                frequency.fill(0);
                waveform.fill(128);
            }

            const volume = Math.max(0.2, el.volume);
            const volumeScale = active ? Math.min(4, 1 / volume) : 1;

            return {
                frequency,
                waveform,
                sampleRate: context?.sampleRate ?? 48000,
                volumeScale,
                active,
                dt,
            };
        },
    };
}
