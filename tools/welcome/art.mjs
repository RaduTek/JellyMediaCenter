/**
 * Invented posters, covers and photos, drawn from nothing but a number, so that the pictures of the
 * welcome page show no artwork that belongs to somebody.
 */
const PALETTES = [
    ['#0b1d3a', '#1f5f8b', '#f2a65a', '#f7e7ce'],
    ['#2b0f2e', '#8c2f5c', '#f26b4e', '#ffe0a3'],
    ['#06281f', '#1b6b4f', '#a7c957', '#f2f7d5'],
    ['#1a1033', '#4b3b8f', '#c77dff', '#fbe4ff'],
    ['#2d1608', '#9c4a1a', '#f4a63a', '#fff1c9'],
    ['#0c2229', '#2b7a78', '#def2f1', '#feffff'],
    ['#30090b', '#a4161a', '#ff8c61', '#ffe5d4'],
    ['#101820', '#3d5a80', '#98c1d9', '#ee6c4d'],
    ['#e8dcc4', '#c9ada7', '#6d597a', '#22223b'],
    ['#f1faee', '#a8dadc', '#457b9d', '#e63946'],
];

/** Always the same numbers for the same seed. */
export function randomFrom(seed) {
    let state = (seed + 1) * 48271;

    return () => {
        state = (state * 16807) % 2147483647;

        return state / 2147483647;
    };
}

const points = (list) => list.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L');

function ridges({ w, h, random, colours: [dark, middle, light, pale] }) {
    const layers = [0.52, 0.64, 0.76, 0.88].map((level, layer) => {
        const line = Array.from({ length: 13 }, (_, i) => [
            (i / 12) * w,
            h * (level + (random() - 0.6) * (0.2 - layer * 0.035)),
        ]);

        const colour = layer < 2 ? middle : dark;

        return `<path d="M0 ${h}L${points(line)}L${w} ${h}Z" fill="${colour}"
            fill-opacity="${0.45 + layer * 0.18}"/>`;
    });

    return `<rect width="${w}" height="${h}" fill="url(#sky)"/>
        <circle cx="${w * (0.25 + random() * 0.5)}" cy="${h * 0.34}" r="${Math.min(w, h) * 0.13}"
            fill="${pale}"/>
        <rect y="${h * 0.4}" width="${w}" height="${h * 0.2}" fill="${light}" opacity=".25"/>
        ${layers.join('')}`;
}

function city({ w, h, random, colours: [dark, , light, pale] }) {
    let x = 0;
    let towers = '';

    while (x < w) {
        const width = w * (0.07 + random() * 0.09);
        const top = h * (0.4 + random() * 0.32);
        towers += `<rect x="${x}" y="${top}" width="${width + 1}" height="${h}" fill="${dark}"/>`;

        for (let y = top + h * 0.03; y < h; y += h * 0.035) {
            for (let k = 0.2; k < 0.9; k += 0.3) {
                if (random() < 0.4) {
                    towers += `<rect x="${x + width * k}" y="${y}" width="${width * 0.13}"
                        height="${h * 0.014}" fill="${light}" opacity="${0.4 + random() * 0.6}"/>`;
                }
            }
        }

        x += width;
    }

    return `<rect width="${w}" height="${h}" fill="url(#sky)"/>
        <circle cx="${w * 0.7}" cy="${h * 0.22}" r="${Math.min(w, h) * 0.11}" fill="${pale}"/>
        ${towers}`;
}

function planet({ w, h, random, colours: [dark, middle, light, pale] }) {
    const size = Math.min(w, h);

    const stars = Array.from(
        { length: 70 },
        () => `<circle cx="${random() * w}" cy="${random() * h}" r="${size * 0.004 * random()}"
            fill="${pale}"/>`,
    );

    return `<rect width="${w}" height="${h}" fill="${dark}"/>${stars.join('')}
        <g transform="translate(${w * 0.5} ${h * 0.42}) rotate(-22)">
            <circle r="${size * 0.27}" fill="url(#ball)"/>
            <ellipse rx="${size * 0.45}" ry="${size * 0.08}" fill="none" stroke="${light}"
                stroke-width="${size * 0.02}" stroke-dasharray="${size * 1.02} ${size * 0.6}"/>
        </g>
        <path d="M0 ${h}V${h * 0.86}Q${w / 2} ${h * 0.76} ${w} ${h * 0.86}V${h}Z" fill="${middle}"/>`;
}

function sea({ w, h, random, colours: [dark, middle, light, pale] }) {
    const bands = Array.from({ length: 9 }, (_, i) => {
        const y = h * (0.56 + i * 0.05);
        const x = random() * w * 0.6;

        return `<rect x="${x}" y="${y}" width="${w * (0.25 + random() * 0.4)}" height="${h * 0.008}"
            fill="${pale}" opacity="${0.5 - i * 0.04}"/>`;
    });

    const boat = `<g transform="translate(${w * 0.36} ${h * 0.6}) scale(${Math.min(w, h) / 420})">
        <path d="M-40 0H44L28 18H-26ZM0 -6V-88L36 -6ZM-6 -6V-66L-32 -6Z" fill="${dark}"/></g>`;

    return `<rect width="${w}" height="${h}" fill="url(#sky)"/>
        <circle cx="${w * 0.62}" cy="${h * 0.55}" r="${Math.min(w, h) * 0.2}" fill="${light}"/>
        <rect y="${h * 0.55}" width="${w}" height="${h}" fill="${middle}"/>${bands.join('')}${boat}`;
}

function forest({ w, h, random, colours: [dark, middle, , pale] }) {
    const rows = [0.62, 0.78, 0.96].map((level, row) => {
        const trees = Array.from({ length: 14 }, () => {
            const x = random() * w;
            const tall = h * (0.2 + random() * 0.14) * (0.7 + row * 0.3);
            const y = h * level;

            return `<path d="M${x} ${y - tall}L${x + tall * 0.24} ${y}H${x - tall * 0.24}Z"/>`;
        });

        return `<g fill="${row ? dark : middle}" opacity="${0.55 + row * 0.22}">${trees.join('')}
            <rect y="${h * level - 1}" width="${w}" height="${h}"/></g>`;
    });

    return `<rect width="${w}" height="${h}" fill="url(#sky)"/>
        <circle cx="${w * 0.3}" cy="${h * 0.24}" r="${Math.min(w, h) * 0.1}" fill="${pale}"/>
        ${rows.join('')}`;
}

function rays({ w, h, colours: [dark, , light, pale] }) {
    const reach = w + h;

    const beams = Array.from({ length: 14 }, (_, i) => {
        const from = (i / 14) * Math.PI * 2;
        const to = from + Math.PI / 14;
        const at = (angle) => [w / 2 + Math.cos(angle) * reach, h * 0.6 + Math.sin(angle) * reach];

        return `<path d="M${w / 2} ${h * 0.6}L${points([at(from), at(to)])}Z" fill="${light}"/>`;
    });

    return `<rect width="${w}" height="${h}" fill="${pale}"/>${beams.join('')}
        <circle cx="${w / 2}" cy="${h * 0.6}" r="${Math.min(w, h) * 0.25}" fill="${dark}"/>
        <circle cx="${w / 2}" cy="${h * 0.6}" r="${Math.min(w, h) * 0.05}" fill="${pale}"/>`;
}

function rings({ w, h, random, colours }) {
    const x = w * (0.2 + random() * 0.6);
    const y = h * (0.3 + random() * 0.5);

    const circles = Array.from(
        { length: 9 },
        (_, i) => `<circle cx="${x}" cy="${y}" r="${Math.max(w, h) * (0.9 - i * 0.1)}"
            fill="${colours[i % 4]}"/>`,
    );

    return `<rect width="${w}" height="${h}" fill="${colours[3]}"/>${circles.join('')}`;
}

function blocks({ w, h, random, colours }) {
    const size = Math.min(w, h) / 3;
    let shapes = '';

    for (let y = 0; y < h; y += size) {
        for (let x = 0; x < w; x += size) {
            const [back, front] = [colours[Math.floor(random() * 4)], colours[2]];
            const turn = Math.floor(random() * 4) * 90;

            shapes += `<g transform="translate(${x + size / 2} ${y + size / 2}) rotate(${turn})">
                <rect x="${-size / 2}" y="${-size / 2}" width="${size + 1}" height="${size + 1}"
                    fill="${back}"/>
                <path d="M${-size / 2} ${-size / 2}H${size / 2}A${size} ${size} 0 0 1
                    ${-size / 2} ${size / 2}Z" fill="${front}"/></g>`;
        }
    }

    return shapes;
}

const SCENES = { ridges, city, planet, sea, forest, rays, rings, blocks };

const NAMES = Object.keys(SCENES);

/** Quiet scenes for films and photos; covers of albums may be any of them. */
const LANDSCAPES = NAMES.slice(0, 5);

function lettering(title, w, h) {
    if (!title) {
        return '';
    }

    const lines = title.split(' ').reduce((all, word) => {
        const last = all[all.length - 1];

        return last && last.length + word.length < 9
            ? [...all.slice(0, -1), `${last} ${word}`]
            : [...all, word];
    }, []);

    const longest = Math.max(...lines.map((line) => line.length));
    const size = Math.min(w * 0.17, (w * 1.45) / longest);

    const text = lines.map(
        (line, i) => `<text x="${w / 2}" y="${h * 0.95 - (lines.length - 1 - i) * size * 1.02}"
            text-anchor="middle">${line.toUpperCase()}</text>`,
    );

    return `<rect y="${h * 0.6}" width="${w}" height="${h * 0.4}" fill="url(#shade)"/>
        <g font-family="sans-serif" font-weight="600" font-size="${size}" fill="#fff"
            letter-spacing="${size * 0.04}">${text.join('')}</g>`;
}

export function draw({ seed, w, h, title, album = false }) {
    const random = randomFrom(seed);
    random();
    const colours = PALETTES[Math.floor(random() * PALETTES.length)];
    const names = album ? NAMES : LANDSCAPES;
    const scene = SCENES[names[seed % names.length]];
    // The light palettes begin with their pale colours.
    const [dark, middle, light, pale] = colours;

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}"
        height="${h}">
        <defs>
            <linearGradient id="sky" x2="0" y2="1">
                <stop offset="0" stop-color="${middle}"/>
                <stop offset=".6" stop-color="${light}"/>
                <stop offset="1" stop-color="${pale}"/>
            </linearGradient>
            <radialGradient id="ball" cx=".3" cy=".3" r=".8">
                <stop offset="0" stop-color="${pale}"/>
                <stop offset=".5" stop-color="${light}"/>
                <stop offset="1" stop-color="${dark}"/>
            </radialGradient>
            <linearGradient id="shade" x2="0" y2="1">
                <stop offset="0" stop-color="#000" stop-opacity="0"/>
                <stop offset="1" stop-color="#000" stop-opacity=".7"/>
            </linearGradient>
        </defs>
        ${scene({ w, h, random, colours })}${lettering(title, w, h)}
    </svg>`;
}
