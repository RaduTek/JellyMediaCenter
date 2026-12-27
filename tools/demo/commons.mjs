/** Asks Wikimedia Commons about files, as seldom as possible: it soon refuses too many requests. */
const API = 'https://commons.wikimedia.org/w/api.php';
const BATCH = 50;
const PAUSE = 2000;
const ATTEMPTS = 6;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** The addresses of the answers are marked with where they were asked for. */
const bare = (address) => address?.replace(/\?utm_.*$/, '');

async function ask(parameters) {
    const query = new URLSearchParams({ format: 'json', formatversion: '2', ...parameters });

    for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
        const response = await fetch(`${API}?${query}`, {
            headers: { 'User-Agent': 'jellymediacenter-demo-builder/1.0' },
        });

        if (response.ok) {
            return response.json();
        }

        const seconds = Number(response.headers.get('Retry-After')) || 20;
        console.log(`Commons answered ${response.status}, trying again in ${seconds} s`);
        await wait(seconds * 1000);
    }

    throw new Error('Wikimedia Commons keeps refusing.');
}

/** What is known about each file, by the name it was asked for. */
export async function describe(names) {
    const wanted = [...new Set(names)];
    const files = new Map();

    for (let start = 0; start < wanted.length; start += BATCH) {
        if (start) {
            await wait(PAUSE);
        }

        const batch = wanted.slice(start, start + BATCH);

        const { query } = await ask({
            action: 'query',
            redirects: '1',
            titles: batch.map((name) => `File:${name}`).join('|'),
            prop: 'videoinfo',
            viprop: 'url|size|mime|derivatives|extmetadata|timedtext',
            viurlwidth: '500',
            viextmetadatafilter: 'LicenseShortName|LicenseUrl|Artist',
            viextmetadatalanguage: 'en',
        });

        const moved = [...(query.normalized ?? []), ...(query.redirects ?? [])];
        const pages = new Map(query.pages.map((page) => [page.title, page]));

        for (const name of batch) {
            let title = `File:${name}`;

            for (const { from, to } of moved) {
                if (from === title) {
                    title = to;
                }
            }

            const info = pages.get(title)?.videoinfo?.[0];

            if (info) {
                files.set(name, {
                    ...info,
                    title,
                    url: bare(info.url),
                    thumburl: bare(info.thumburl),
                    descriptionurl: bare(info.descriptionurl),
                });
            }
        }
    }

    return files;
}
