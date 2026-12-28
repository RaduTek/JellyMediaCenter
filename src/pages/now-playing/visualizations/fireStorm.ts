import { clamp } from '../../../lib/math';
import { sampleLogBands } from './bands';
import { VisualizationInstance, VisualizationPreset } from './types';

const GRID_W = 280;
const GRID_H = 158;
const STEP_TIME = 1 / 60;

/** 256-entry black -> crimson -> orange -> yellow -> white combustion palette (RGBA). */
function buildPalette(): Uint8ClampedArray {
    const palette = new Uint8ClampedArray(256 * 4);

    for (let i = 0; i < 256; i++) {
        const offset = i * 4;
        let r = 0;
        let g = 0;
        let b = 0;

        if (i < 64) {
            r = i * 4;
        } else if (i < 128) {
            r = 255;
            g = (i - 64) * 3;
        } else if (i < 192) {
            r = 255;
            g = 192 + (i - 128);
            b = Math.floor((i - 128) * 1.4);
        } else {
            r = 255;
            g = 255;
            b = 90 + Math.floor(((i - 192) / 63) * 165);
        }

        palette[offset] = r;
        palette[offset + 1] = g;
        palette[offset + 2] = b;
        palette[offset + 3] = 255;
    }

    return palette;
}

const PALETTE = buildPalette();

function createFireStorm(): VisualizationInstance {
    const bands = new Float32Array(GRID_W);
    const heat = new Uint8Array(GRID_W * GRID_H);
    const buffer = document.createElement('canvas');
    buffer.width = GRID_W;
    buffer.height = GRID_H;
    const bctx = buffer.getContext('2d');
    const image = bctx ? bctx.createImageData(GRID_W, GRID_H) : null;
    let carry = 0;

    const reset = () => {
        bands.fill(0);
        heat.fill(0);
        carry = 0;
    };

    const seedFlames = () => {
        const baseRow = (GRID_H - 1) * GRID_W;

        for (let x = 0; x < GRID_W; x++) {
            const energy = bands[x];
            const flicker = 0.78 + Math.random() * 0.32;
            const spark = clamp(Math.round(energy * flicker * 265), 0, 255);
            heat[baseRow + x] = spark;

            // Inject rising flame tongues proportional to spectrum spikes.
            const spikeRows = Math.round(energy * GRID_H * 0.42);

            for (let row = 1; row <= spikeRows; row++) {
                const y = GRID_H - 1 - row;
                const falloff = 1 - row / (spikeRows + 1);
                const cellHeat = clamp(Math.round(spark * (0.55 + 0.45 * falloff)), 0, 255);
                const idx = y * GRID_W + x;

                if (cellHeat > heat[idx]) {
                    heat[idx] = cellHeat;
                }
            }
        }
    };

    const stepSimulation = () => {
        for (let y = 0; y < GRID_H - 1; y++) {
            const row = y * GRID_W;
            const below = (y + 1) * GRID_W;
            const lower = Math.min(GRID_H - 1, y + 2) * GRID_W;

            for (let x = 0; x < GRID_W; x++) {
                const left = x > 0 ? x - 1 : 0;
                const right = x < GRID_W - 1 ? x + 1 : GRID_W - 1;

                const avg =
                    (heat[below + left] +
                        heat[below + x] * 2 +
                        heat[below + right] +
                        heat[lower + x]) /
                    5;

                const cooling = 2.4 + Math.random() * 2.2;
                const next = Math.max(0, Math.floor(avg - cooling));
                let shift = 0;
                const roll = Math.random();

                if (roll < 0.125) {
                    shift = -1;
                } else if (roll < 0.25) {
                    shift = 1;
                }

                const targetX = clamp(x + shift, 0, GRID_W - 1);
                heat[row + targetX] = next;
            }
        }
    };

    const draw: VisualizationInstance['draw'] = (frame, { ctx, width, height }) => {
        if (!bctx || !image) {
            return;
        }

        sampleLogBands(frame, bands, 40, 14000);
        carry = Math.min(carry + frame.dt, STEP_TIME * 3);

        while (carry >= STEP_TIME) {
            seedFlames();
            stepSimulation();
            carry -= STEP_TIME;
        }

        const pixels = image.data;

        for (let i = 0; i < heat.length; i++) {
            const p = heat[i] * 4;
            const o = i * 4;
            pixels[o] = PALETTE[p];
            pixels[o + 1] = PALETTE[p + 1];
            pixels[o + 2] = PALETTE[p + 2];
            pixels[o + 3] = 255;
        }

        bctx.putImageData(image, 0, 0);
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(buffer, 0, 0, width, height);
    };

    return { draw, reset };
}

export const fireStormPreset: VisualizationPreset = {
    id: 'bars-and-waves:fire-storm',
    name: 'Fire Storm',
    group: 'Bars and Waves',
    create: createFireStorm,
};
