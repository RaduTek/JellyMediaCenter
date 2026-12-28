import { sampleLogBands } from './bands';
import { VisualizationInstance, VisualizationPreset } from './types';

const COLUMNS = 200;

function createOceanMist(): VisualizationInstance {
    const target = new Float32Array(COLUMNS);
    const levels = new Float32Array(COLUMNS);
    const buffer = document.createElement('canvas');
    const scratch = document.createElement('canvas');
    const bctx = buffer.getContext('2d');
    const sctx = scratch.getContext('2d');
    let phase = 0;

    const ensureSize = (width: number, height: number) => {
        const bw = Math.max(1, Math.min(960, Math.round(width)));
        const bh = Math.max(1, Math.min(540, Math.round(height)));

        if (buffer.width !== bw || buffer.height !== bh) {
            buffer.width = bw;
            buffer.height = bh;
            scratch.width = bw;
            scratch.height = bh;

            if (bctx) {
                bctx.fillStyle = '#000';
                bctx.fillRect(0, 0, bw, bh);
            }
        }
    };

    const reset = () => {
        target.fill(0);
        levels.fill(0);
        phase = 0;

        if (bctx) {
            bctx.fillStyle = '#000';
            bctx.fillRect(0, 0, buffer.width, buffer.height);
        }
    };

    const draw: VisualizationInstance['draw'] = (frame, { ctx, width, height }) => {
        ensureSize(width, height);

        if (!bctx || !sctx) {
            return;
        }

        sampleLogBands(frame, target, 40, 15000);

        const dt = frame.dt;
        phase += dt * 1.8;
        const attack = 1 - Math.exp(-dt * 20);
        const decay = 1 - Math.exp(-dt * 6);

        const bw = buffer.width;
        const bh = buffer.height;

        // Drift the previous frame gently upward with a subtle horizontal shimmer.
        sctx.clearRect(0, 0, bw, bh);
        sctx.drawImage(buffer, 0, 0);

        bctx.fillStyle = '#00040c';
        bctx.fillRect(0, 0, bw, bh);

        const driftY = Math.max(1, Math.round(dt * 95));
        const driftX = Math.sin(phase) * 0.8;

        bctx.save();
        bctx.globalAlpha = Math.pow(0.88, dt * 60);
        bctx.drawImage(scratch, driftX, -driftY);
        bctx.restore();

        // Draw dense fluid vertical spectrum lines rising from the bottom.
        const gradient = bctx.createLinearGradient(0, bh, 0, bh * 0.14);
        gradient.addColorStop(0, '#041b4e');
        gradient.addColorStop(0.32, '#0c57b8');
        gradient.addColorStop(0.68, '#1fc6e8');
        gradient.addColorStop(0.92, '#9cf4ff');
        gradient.addColorStop(1, '#e8feff');

        const colWidth = bw / COLUMNS;
        const drawWidth = Math.max(1, Math.ceil(colWidth));

        bctx.fillStyle = gradient;

        for (let i = 0; i < COLUMNS; i++) {
            const next = target[i];
            const rate = next > levels[i] ? attack : decay;
            levels[i] += (next - levels[i]) * rate;

            // Smooth neighboring columns slightly so the silhouette flows like water.
            const left = i > 0 ? levels[i - 1] : levels[i];
            const right = i < COLUMNS - 1 ? levels[i + 1] : levels[i];
            const smooth = levels[i] * 0.6 + (left + right) * 0.2;
            const barHeight = Math.round(smooth * bh * 0.82);

            if (barHeight > 0) {
                const x = Math.floor(i * colWidth);
                const y = bh - barHeight;
                bctx.fillRect(x, y, drawWidth, barHeight);
            }
        }

        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(buffer, 0, 0, width, height);
    };

    return { draw, reset };
}

export const oceanMistPreset: VisualizationPreset = {
    id: 'bars-and-waves:ocean-mist',
    name: 'Ocean Mist',
    group: 'Bars and Waves',
    create: createOceanMist,
};
