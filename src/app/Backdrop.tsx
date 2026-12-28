import { useEffect, useRef } from 'react';
import { useActive } from '../lib/activity';
import { useFlag } from '../lib/flag';
import { animatedBackdrop, still } from '../lib/motion';

/** Soft light sheets need far fewer pixels than the screen, and barely move each second. */
const WIDTH = 480;
const HEIGHT = 270;
const INTERVAL_MS = 1000 / 12;

interface LightLayer {
    src: string;
    duration: number;
    delay: number;
}

interface ShardLayer extends LightLayer {
    left: number;
    top: number;
    width: number;
    height: number;
}

const LIGHTS: LightLayer[] = [
    { src: './wmc/bg.layer4.webp', duration: 26, delay: 0 },
    { src: './wmc/bg.layer5.webp', duration: 34, delay: -13 },
    { src: './wmc/bg.layer6.webp', duration: 21, delay: -8 },
];

const SHARDS: ShardLayer[] = [
    {
        src: './wmc/bg.shard1.webp',
        left: 0.215,
        top: 0.13,
        width: 0.29,
        height: 0.83,
        duration: 19,
        delay: 0,
    },
    {
        src: './wmc/bg.shard2.webp',
        left: 0.86,
        top: 0.18,
        width: 0.146,
        height: 0.64,
        duration: 25,
        delay: -9,
    },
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

    for (const layer of LIGHTS) {
        const img = imageOf(layer.src, onLoad);

        if (!img.complete || !img.naturalWidth) {
            continue;
        }

        const wave = 0.5 - 0.5 * Math.cos((Math.PI * (time - layer.delay)) / layer.duration);
        const scaledWidth = WIDTH * 1.03;
        const offset = (-0.015 + 0.03 * wave) * WIDTH;
        const x = (WIDTH - scaledWidth) / 2 + offset;

        ctx.globalAlpha = 0.06 + 0.44 * wave;
        ctx.drawImage(img, x, 0, scaledWidth, HEIGHT);
    }

    for (const shard of SHARDS) {
        const img = imageOf(shard.src, onLoad);

        if (!img.complete || !img.naturalWidth) {
            continue;
        }

        const wave = 0.5 - 0.5 * Math.cos((2 * Math.PI * (time - shard.delay)) / shard.duration);
        const alpha = 0.34 * wave;

        if (alpha <= 0.002) {
            continue;
        }

        const width = shard.width * WIDTH;
        const height = shard.height * HEIGHT;
        const x = shard.left * WIDTH + (-0.04 + 0.1 * wave) * width;
        const y = shard.top * HEIGHT;

        ctx.globalAlpha = alpha;
        ctx.drawImage(img, x, y, width, height);
    }

    ctx.globalAlpha = 1;
}

/** The original backdrop: a still base with sheets of light that slowly come and go. */
export function Backdrop({ paused = false }: { paused?: boolean }) {
    const animated = useFlag(animatedBackdrop);
    const active = useActive();
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const running = animated && active && !paused && !still();

    useEffect(() => {
        const canvas = canvasRef.current;

        if (!canvas || !animated || still()) {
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
    }, [animated, running]);

    if (!animated || still()) {
        return null;
    }

    return (
        <canvas
            className="backdrop-anim"
            ref={canvasRef}
            width={WIDTH}
            height={HEIGHT}
            aria-hidden
        />
    );
}
