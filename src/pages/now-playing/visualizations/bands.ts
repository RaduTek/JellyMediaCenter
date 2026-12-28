import { clamp } from '../../../lib/math';
import { AudioFrame } from '../../../player/analyser';

/**
 * Samples the linear FFT bins into logarithmically spaced frequency bands, matching how Windows
 * Media Player's Bars and Waves group gives bass frequencies wider visual space than treble.
 */
export function sampleLogBands(frame: AudioFrame, out: Float32Array, minHz = 36, maxHz = 15000) {
    const count = out.length;

    if (!frame.active) {
        out.fill(0);

        return;
    }

    const bins = frame.frequency;
    const nyquist = frame.sampleRate / 2;
    const binCount = bins.length;
    const ratio = maxHz / minHz;

    for (let i = 0; i < count; i++) {
        const lowHz = minHz * ratio ** (i / count);
        const highHz = minHz * ratio ** ((i + 1) / count);
        const start = clamp(Math.floor((lowHz / nyquist) * binCount), 0, binCount - 1);
        const end = clamp(Math.ceil((highHz / nyquist) * binCount), start + 1, binCount);

        let sum = 0;
        let peak = 0;

        for (let bin = start; bin < end; bin++) {
            const value = bins[bin];
            sum += value;

            if (value > peak) {
                peak = value;
            }
        }

        const average = sum / (end - start);
        const blended = (average * 0.65 + peak * 0.35) / 255;

        // Gentle treble lift so higher bands stay lively alongside bass.
        const tilt = 0.85 + 0.35 * (i / Math.max(1, count - 1));
        out[i] = clamp(blended * frame.volumeScale * tilt, 0, 1);
    }
}
