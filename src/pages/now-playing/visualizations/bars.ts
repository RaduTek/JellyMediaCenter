import { sampleLogBands } from './bands';
import { VisualizationInstance, VisualizationPreset } from './types';

const BANDS = 40;
const PEAK_HOLD = 0.32;
const PEAK_GRAVITY = 1.65;

function createBars(): VisualizationInstance {
    const target = new Float32Array(BANDS);
    const levels = new Float32Array(BANDS);
    const peaks = new Float32Array(BANDS);
    const hold = new Float32Array(BANDS);
    const velocity = new Float32Array(BANDS);

    const reset = () => {
        target.fill(0);
        levels.fill(0);
        peaks.fill(0);
        hold.fill(0);
        velocity.fill(0);
    };

    const draw: VisualizationInstance['draw'] = (frame, { ctx, width, height }) => {
        sampleLogBands(frame, target, 38, 14500);

        const dt = frame.dt;
        const decay = 1 - Math.exp(-dt * 7.5);

        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, width, height);

        const padX = Math.round(width * 0.035);
        const padTop = Math.round(height * 0.12);
        const usableWidth = width - padX * 2;
        const usableHeight = height - padTop;
        const slot = usableWidth / BANDS;
        const gap = Math.max(2, Math.round(slot * 0.18));
        const barWidth = Math.max(2, slot - gap);
        const capHeight = Math.max(3, Math.round(height * 0.008));

        const gradient = ctx.createLinearGradient(0, height, 0, padTop);
        gradient.addColorStop(0, '#0a7a1f');
        gradient.addColorStop(0.45, '#34d42c');
        gradient.addColorStop(0.8, '#a4ff2e');
        gradient.addColorStop(1, '#e8ff6b');

        for (let i = 0; i < BANDS; i++) {
            const next = target[i];

            if (next >= levels[i]) {
                levels[i] = next;
            } else {
                levels[i] += (next - levels[i]) * decay;
            }

            if (levels[i] >= peaks[i]) {
                peaks[i] = levels[i];
                hold[i] = PEAK_HOLD;
                velocity[i] = 0;
            } else if (hold[i] > 0) {
                hold[i] -= dt;
            } else {
                velocity[i] += PEAK_GRAVITY * dt;
                peaks[i] = Math.max(levels[i], peaks[i] - velocity[i] * dt);
            }

            const x = Math.round(padX + i * slot + gap / 2);
            const barHeight = Math.round(levels[i] * usableHeight);

            if (barHeight > 0) {
                const y = height - barHeight;
                ctx.fillStyle = gradient;
                ctx.fillRect(x, y, barWidth, barHeight);
            }

            if (peaks[i] > 0.005) {
                const peakY = Math.round(height - peaks[i] * usableHeight) - capHeight;
                ctx.fillStyle = '#d4ff78';
                ctx.fillRect(x, Math.max(padTop, peakY), barWidth, capHeight);
            }
        }
    };

    return { draw, reset };
}

export const barsPreset: VisualizationPreset = {
    id: 'bars-and-waves:bars',
    name: 'Bars',
    group: 'Bars and Waves',
    create: createBars,
};
