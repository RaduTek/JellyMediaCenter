import { useEffect, useRef } from 'react';
import { useActive } from '../lib/activity';
import { still } from '../lib/motion';

/** Soft, 5%-opacity waves need far fewer pixels than the screen and move slowly. */
const WIDTH = 960;
const HEIGHT = 540;
const SCALE_X = WIDTH / 1366;
const SCALE_Y = HEIGHT / 768;
const INTERVAL_MS = 1000 / 15;

interface Wave {
    src: string;
    length: number;
    height: number;
    time: number;
    reverse?: boolean;
    invertSwell?: boolean;
}

const SMALL = './wmc/wave.small.webp';
const LARGE = './wmc/wave.large.webp';

const WAVES: Wave[] = [
    { src: LARGE, length: 1300, height: 76, time: 70 },
    { src: SMALL, length: 630, height: 156, time: 46, reverse: true },
    { src: SMALL, length: 790, height: 200, time: 62 },
    { src: SMALL, length: 880, height: 92, time: 54, reverse: true, invertSwell: true },
    { src: SMALL, length: 1120, height: 132, time: 83 },
];

const images = new Map<string, HTMLImageElement>();

function imageOf(src: string, onLoad: () => void) {
    const existing = images.get(src);

    if (existing) {
        return existing;
    }

    const img = new Image();
    img.src = src;
    img.addEventListener('load', onLoad, { once: true });
    images.set(src, img);

    return img;
}

function drawFrame(ctx: CanvasRenderingContext2D, time: number, onLoad: () => void) {
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    ctx.globalAlpha = 0.05;

    for (const wave of WAVES) {
        const img = imageOf(wave.src, onLoad);

        if (!img.complete || !img.naturalWidth) {
            continue;
        }

        const tileWidth = wave.length * SCALE_X;
        const progress = (time % wave.time) / wave.time;
        const drift = wave.reverse ? -progress * tileWidth : (progress - 1) * tileWidth;

        const swellPhase = (Math.PI * time) / (wave.time * 0.37);
        const raw = 0.5 - 0.5 * Math.cos(swellPhase);
        const blend = wave.invertSwell ? 1 - raw : raw;
        const scaleY = 1.1 - 0.5 * blend;

        const height = wave.height * SCALE_Y * scaleY;
        const top = (HEIGHT - height) / 2;

        for (let x = drift; x < WIDTH; x += tileWidth) {
            ctx.drawImage(img, x, top, tileWidth, height);
        }
    }

    ctx.globalAlpha = 1;
}

/** The background of the song list: thin waves that drift through a blue haze. */
export function Waves({ on }: { on: boolean }) {
    const active = useActive();
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const running = on && active && !still();

    useEffect(() => {
        const canvas = canvasRef.current;

        if (!canvas || !on) {
            return;
        }

        const ctx = canvas.getContext('2d');

        if (!ctx) {
            return;
        }

        const render = () => drawFrame(ctx, performance.now() / 1000, render);

        render();

        if (!running) {
            return;
        }

        const timer = window.setInterval(render, INTERVAL_MS);

        return () => window.clearInterval(timer);
    }, [on, running]);

    return (
        <div className={on ? 'waves on' : 'waves'} aria-hidden>
            <canvas className="waves-canvas" ref={canvasRef} width={WIDTH} height={HEIGHT} />
        </div>
    );
}
