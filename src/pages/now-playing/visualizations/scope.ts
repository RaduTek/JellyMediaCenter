import { clamp } from '../../../lib/math';
import { VisualizationInstance, VisualizationPreset } from './types';

/** Finds a rising zero-crossing so steady tones stay locked horizontally like an oscilloscope. */
function findTrigger(samples: Float32Array, searchLength: number): number {
    for (let i = 1; i < searchLength; i++) {
        if (samples[i - 1] < 0 && samples[i] >= 0) {
            return i;
        }
    }

    return 0;
}

/**
 * Zero-phase low-pass filter (forward + backward 1st-order pass) to attenuate high-frequency
 * noise without shifting the waveform horizontally.
 */
function lowPass(
    source: Uint8Array,
    out: Float32Array,
    sampleRate: number,
    cutoffHz: number,
    scale: number,
) {
    const count = source.length;
    const alpha = 1 / (1 + sampleRate / (2 * Math.PI * cutoffHz));

    let value = ((source[0] - 128) / 128) * scale;
    out[0] = value;

    for (let i = 1; i < count; i++) {
        const next = ((source[i] - 128) / 128) * scale;
        value += alpha * (next - value);
        out[i] = value;
    }

    for (let i = count - 2; i >= 0; i--) {
        value += alpha * (out[i] - value);
        out[i] = value;
    }
}

const FRAME_TIME = 1 / 30;
const CUTOFF_HZ = 10000;

function createScope(): VisualizationInstance {
    let elapsed = FRAME_TIME;
    let filtered = new Float32Array(0);

    const reset = () => {
        elapsed = FRAME_TIME;
    };

    const draw: VisualizationInstance['draw'] = (frame, { ctx, width, height, dpr }) => {
        elapsed += frame.dt;

        if (elapsed < FRAME_TIME) {
            return;
        }

        elapsed %= FRAME_TIME;

        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, width, height);

        const samples = frame.waveform;

        if (filtered.length !== samples.length) {
            filtered = new Float32Array(samples.length);
        }

        if (frame.active) {
            lowPass(samples, filtered, frame.sampleRate, CUTOFF_HZ, frame.volumeScale);
        } else {
            filtered.fill(0);
        }

        const triggerSearch = Math.min(512, Math.floor(samples.length / 4));
        const windowSize = samples.length - triggerSearch;
        const start = frame.active ? findTrigger(filtered, triggerSearch) : 0;
        const midY = height / 2;
        const amplitude = height * 0.25;

        ctx.save();
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';

        const trace = () => {
            ctx.beginPath();

            for (let i = 0; i < windowSize; i++) {
                const x = (i / (windowSize - 1)) * width;
                const scaled = clamp(filtered[start + i], -1, 1);
                const y = midY - scaled * amplitude;

                if (i === 0) {
                    ctx.moveTo(x, y);
                } else {
                    ctx.lineTo(x, y);
                }
            }

            ctx.stroke();
        };

        // Soft outer phosphor bloom.
        ctx.strokeStyle = 'rgb(0 230 76 / 0.35)';
        ctx.lineWidth = Math.max(4, 5 * dpr);
        trace();

        // Crisp bright green trace core.
        ctx.strokeStyle = '#5cff7a';
        ctx.lineWidth = Math.max(1.5, 2 * dpr);
        trace();

        ctx.restore();
    };

    return { draw, reset };
}

export const scopePreset: VisualizationPreset = {
    id: 'bars-and-waves:scope',
    name: 'Scope',
    group: 'Bars and Waves',
    create: createScope,
};
