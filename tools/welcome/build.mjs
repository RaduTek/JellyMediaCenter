/**
 * Makes the pictures of the welcome page, public/wmc/welcome.*.webp: photographs of the app with an
 * invented library, on the canvas and with the reflection of the original's FIRSTRUN.WELCOMECAROUSEL
 * pictures. Needs ImageMagick, Playwright and the fonts of Windows Media Center in ehres/ehome.
 *
 *     npm install --no-save playwright && npx playwright install chromium
 *     npm run dev
 *     node tools/welcome/build.mjs http://localhost:5173
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { devices } from './devices.mjs';
import { serve, SERVER, SESSION } from './server.mjs';

const app = process.argv[2] ?? 'http://localhost:5173';
const root = join(import.meta.dirname, '../..');
const out = join(root, 'public/wmc');
const work = mkdtempSync(join(tmpdir(), 'welcome-'));

/** Twice the size of the original, whose pictures are 572 x 322 on a canvas of 572 x 450. */
const PICTURE = [1144, 644];
const CANVAS = [1144, 900];
const TOP = 92;
const REFLECTION = 74;

const magick = (...args) => execFileSync('magick', args.map(String));
const base64 = (file) => readFileSync(file).toString('base64');

const FONTS = [
    ['segoemcl.ttf', 300],
    ['segmcr.ttf', 400],
    ['segmcsb.ttf', 600],
];

const fonts = FONTS.map(([file, weight]) => {
    const source = `data:font/ttf;base64,${base64(join(root, 'ehres/ehome', file))}`;

    return `@font-face { font-family: WMC; font-weight: ${weight}; src: url(${source}); }`;
}).join('\n');

const browser = await chromium.launch({
    args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'],
    executablePath: process.env.CHROMIUM,
});

async function open(address) {
    const context = await browser.newContext({
        viewport: { width: 1366, height: 768 },
        locale: 'en-US',
    });

    const page = await context.newPage();
    await page.clock.setFixedTime(new Date('2026-01-02T20:15:00'));

    await page.addInitScript((session) => {
        localStorage.setItem('jmc.session', JSON.stringify(session));
    }, SESSION);

    await page.route(`${SERVER}/**`, serve);
    await page.goto(`${app}/#/${address}`);
    await page.addStyleTag({ content: fonts });
    await page.waitForTimeout(5000);

    return page;
}

async function press(page, ...keys) {
    for (const key of keys) {
        await page.keyboard.press(key);
        await page.waitForTimeout(500);
    }
}

const SHOTS = {
    start: async () => {
        const page = await open('');
        await press(page, 'ArrowUp', 'ArrowDown');

        return page;
    },
    movies: async () => {
        const page = await open('library/movies');
        await press(page, 'ArrowRight', 'ArrowDown', 'ArrowRight', 'ArrowRight');

        return page;
    },
    details: async () => {
        const page = await open('library/movies');
        await press(page, 'ArrowRight', 'ArrowDown', 'ArrowRight', 'Enter');

        return page;
    },
    music: async () => {
        const page = await open('library/music');
        await press(page, 'ArrowRight', 'ArrowDown', 'Control+Shift+P');

        await page.evaluate(() => {
            location.hash = '#/playing';
        });

        // The covers of the wall fall into place one by one.
        await page.waitForTimeout(7000);

        return page;
    },
    pictures: async () => {
        const page = await open('library/pictures');
        await press(page, 'ArrowRight', 'ArrowDown', 'ArrowRight', 'ArrowRight');

        return page;
    },
};

const shotOf = (name) => join(work, `${name}.png`);

const shots = Object.entries(SHOTS).map(async ([name, shoot]) => {
    const page = await shoot();
    await page.waitForTimeout(1500);
    await page.screenshot({ path: shotOf(name) });
    await page.context().close();
});

await Promise.all(shots);

/** Stands a picture on the glossy floor. "from" is how much of its light the floor returns. */
function reflect(picture, name, bottom, from) {
    const upright = join(work, 'upright.png');
    const mirrored = join(work, 'mirrored.png');
    const [width, height] = CANVAS;

    magick(picture, '-background', 'none', '-extent', `${width}x${height}`, upright);

    // The part above the floor, upside down, with what lies below it fading away.
    magick(
        ...[upright, '-crop', `${width}x${bottom}+0+0`, '+repage', '-flip'],
        ...['-background', 'none', '-extent', `${width}x${REFLECTION}`],
        ...['(', '-size', `${width}x${REFLECTION}`, `gradient:gray(${from}%)-black`, ')'],
        ...['(', '-clone', '0', '-alpha', 'extract', '-clone', '1'],
        ...['-compose', 'Multiply', '-composite', ')'],
        ...['-delete', '1', '-alpha', 'off', '-compose', 'CopyOpacity', '-composite', mirrored],
    );

    magick(
        ...[upright, mirrored, '-geometry', `+0+${bottom + 2}`, '-compose', 'Over', '-composite'],
        ...['-quality', 88, '-define', 'webp:alpha-quality=90', join(out, `welcome.${name}.webp`)],
    );
}

for (const name of ['start', 'details', 'music', 'pictures']) {
    const picture = join(work, `${name}-placed.png`);

    magick(
        ...[shotOf(name), '-filter', 'Lanczos', '-resize', `${PICTURE.join('x')}!`],
        ...['-background', 'none', '-splice', `0x${TOP}`, picture],
    );

    reflect(picture, name, TOP + PICTURE[1], 42);
}

/** Drawn as a page, because screens have rounded corners, light on their glass and shadows. */
const drawing = await browser.newPage({ viewport: { width: CANVAS[0], height: CANVAS[1] } });
const screens = ['start', 'movies', 'music'].map((name) => base64(shotOf(name)));
await drawing.setContent(devices(...screens));
await drawing.screenshot({ path: join(work, 'devices.png'), omitBackground: true });
reflect(join(work, 'devices.png'), 'devices', TOP + PICTURE[1], 34);

const orb = join(work, 'orb.png');

magick(
    ...['-background', 'none', '-density', 219, join(root, 'tools/logo/orb.svg')],
    ...['-gravity', 'North', '-extent', `${CANVAS[0]}x${CANVAS[1]}+0-35`, orb],
);

reflect(orb, 'logo', 726, 16);

await browser.close();
rmSync(work, { recursive: true });
