/**
 * Writes the library of the demo mode, src/api/demo/catalogue.json, from the files of Wikimedia
 * Commons that media.mjs names. Commons tells their addresses, lengths, authors and licences.
 *
 *     node tools/demo/build.mjs            writes the catalogue
 *     node tools/demo/build.mjs --check    only tells whether it is still right
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { format, resolveConfig } from 'prettier';
import { describe } from './commons.mjs';
import { authors, movies, music, pictures, playlists, videos } from './media.mjs';

const OUT = join(import.meta.dirname, '../../src/api/demo/catalogue.json');
const TICKS = 1e7;
const ALLOWED = /^(CC0|Public domain$|CC BY(-SA)? \d)/;
/**
 * Jumping within a large file can take Chromium more than 20 seconds, because its cache still waits
 * for the first request. Lists of small pieces (HLS) do not have that problem, but Commons has them
 * only for some files. The others are taken in a size below this, in bytes.
 */
const LARGEST = 120e6;
const VIDEO_SIZES = ['1080p.vp9.webm', '720p.vp9.webm', '480p.vp9.webm'];
/** Whole films may come with subtitles in dozens of languages. */
const LANGUAGES = ['en', 'de', 'fr', 'es', 'it', 'pt', 'nl', 'pl', 'ro', 'ja'];
/** "Date added" goes by the order of media.mjs, the first being the latest. */
const NEWEST = Date.UTC(2026, 11, 1);
const DAY = 24 * 60 * 60 * 1000;

const songsOf = (album) => album.songs.map(([name, file]) => ({ name, file }));
const inFolders = (folders) => Object.values(folders).flat();

const names = [
    ...music.flatMap((album) => [album.cover, ...songsOf(album).map((song) => song.file)]),
    ...inFolders(pictures).map(([, file]) => file),
    ...inFolders(videos).map(([, file]) => file),
    ...movies.flatMap((movie) => [movie.file, movie.poster]),
];

const files = await describe(names);
const problems = [];
const items = [];
const credits = [];

const slug = (text) =>
    text
        .normalize('NFD')
        .replace(/\p{M}/gu, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');

function textOf(html = '') {
    return html
        .replace(/<(style|script)[^>]*>.*?<\/\1>/gs, '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&quot;/g, '"')
        .replace(/&#0?39;/g, "'")
        .replace(/&nbsp;|&#160;/g, ' ')
        .replace(/\s+/g, ' ')
        .replace(/ ([,;:])/g, '$1')
        .replace(/(Unknown author) ?\1/, '$1')
        .trim();
}

/** A file that is there and may be used, or null after noting what is wrong with it. */
function fileOf(name) {
    const file = files.get(name);

    if (!file) {
        problems.push(`missing: ${name}`);

        return null;
    }

    const license = file.extmetadata?.LicenseShortName?.value ?? 'none';

    if (!ALLOWED.test(license)) {
        problems.push(`licence "${license}": ${name}`);

        return null;
    }

    return file;
}

function pictureOf(name) {
    const file = fileOf(name);
    const template = file?.thumburl?.replace(/\/([^/]*?)500px-/, '/$1{width}px-');

    if (!template?.includes('{width}')) {
        problems.push(`no picture: ${name}`);

        return {};
    }

    return { Primary: `${file.width}x${file.height} ${template}` };
}

function audioOf(name) {
    const file = fileOf(name);

    if (file?.mime === 'audio/mpeg') {
        return file.url;
    }

    const mp3 = file?.derivatives?.find((version) => version.transcodekey === 'mp3');

    if (!mp3) {
        problems.push(`no mp3: ${name}`);
    }

    return bare(mp3?.src);
}

function videoOf(name) {
    const file = fileOf(name);
    const versions = file?.derivatives ?? [];
    const pieces = versions.find((version) => version.type.includes('mpegurl'));

    const whole = VIDEO_SIZES.flatMap((size) =>
        versions.filter((version) => version.transcodekey === size),
    );

    const small = whole.find((one) => (one.bandwidth * file.duration) / 8 < LARGEST);
    const found = pieces ?? small;

    if (!found) {
        problems.push(`no video: ${name}`);
    }

    return bare(found?.src);
}

function bare(address) {
    return address?.replace(/\?utm_.*$/, '');
}

const ticksOf = (name) => Math.round((files.get(name)?.duration ?? 0) * TICKS);

function subtitlesOf(name) {
    const tracks = (files.get(name)?.timedtext ?? []).filter((track) => track.type === 'text/vtt');

    return LANGUAGES.flatMap((language) => {
        const track = tracks.find((one) => one.srclang === language);

        if (!track) {
            return [];
        }

        const Label = new Intl.DisplayNames('en', { type: 'language' }).of(language);

        return [{ Label, Language: language, Url: track.src }];
    });
}

/** "fallback" is who is known to be on a recording that Commons names nobody for. */
function authorOf(name, fallback) {
    const named = textOf(files.get(name).extmetadata.Artist?.value);
    const known = named && named !== 'Unknown author';

    return authors[name] ?? (known ? named : (fallback ?? 'Unknown author'));
}

function credit(group, name, shown, fallback) {
    const file = files.get(name);

    if (!file || group.credits.some((other) => other.page === file.descriptionurl)) {
        return;
    }

    const { LicenseShortName, LicenseUrl } = file.extmetadata;

    group.credits.push({
        title: shown,
        author: authorOf(name, fallback),
        license: LicenseShortName.value,
        licenseUrl: LicenseUrl?.value,
        page: file.descriptionurl,
    });
}

function groupOf(title) {
    const group = { title, credits: [] };
    credits.push(group);

    return group;
}

const added = (place) => new Date(NEWEST - place * DAY).toISOString();

function addLibrary(Id, CollectionType, Name) {
    items.push({ Id, Name, Type: 'CollectionFolder', CollectionType, IsFolder: true });
}

function addMusic() {
    const songCredits = groupOf('Music');
    const coverCredits = groupOf('Album covers');
    const artists = new Map();
    const genres = new Map();
    const byName = new Map();
    addLibrary('music', 'music', 'Music');

    music.forEach((album, place) => {
        const Id = `album-${slug(album.name)}`;
        const artistId = `artist-${slug(album.artist)}`;
        const genreId = `genre-${slug(album.genre)}`;
        const cover = pictureOf(album.cover);
        credit(coverCredits, album.cover, album.name);

        const shared = {
            AlbumArtist: album.artist,
            ArtistIds: [artistId],
            Genres: [album.genre],
            GenreIds: [genreId],
            ProductionYear: album.year,
            DateCreated: added(place),
        };

        const songs = songsOf(album).map(({ name, file }, i) => ({
            Id: `song-${slug(album.name)}-${i + 1}`,
            Name: name,
            Type: 'Audio',
            MediaType: 'Audio',
            ParentId: Id,
            AlbumId: Id,
            Album: album.name,
            AlbumPrimaryImageTag: cover.Primary,
            IndexNumber: i + 1,
            RunTimeTicks: ticksOf(file),
            Url: audioOf(file),
            UserData: album.favorite === name ? { IsFavorite: true } : undefined,
            ...shared,
        }));

        items.push({
            Id,
            Name: album.name,
            Type: 'MusicAlbum',
            ParentId: 'music',
            IsFolder: true,
            ChildCount: songs.length,
            RunTimeTicks: songs.reduce((sum, song) => sum + song.RunTimeTicks, 0),
            ImageTags: cover,
            ...shared,
        });

        items.push(...songs);

        for (const { name, file } of songsOf(album)) {
            credit(songCredits, file, `${name} (${album.name})`, album.artist);
        }

        for (const song of songs) {
            byName.set(song.Name, song);
        }

        if (!artists.has(artistId)) {
            artists.set(artistId, { Name: album.artist, Type: 'MusicArtist', ImageTags: cover });
        }

        genres.set(genreId, { Name: album.genre, Type: 'MusicGenre' });
    });

    for (const [Id, group] of [...artists, ...genres]) {
        items.push({ Id, IsFolder: true, ...group });
    }

    for (const { name, songs } of playlists) {
        const found = songs.map((song) => byName.get(song));

        if (found.includes(undefined)) {
            problems.push(`playlist "${name}" names songs that are not there`);
            continue;
        }

        items.push({
            Id: `playlist-${slug(name)}`,
            Name: name,
            Type: 'Playlist',
            MediaType: 'Audio',
            IsFolder: true,
            ChildCount: songs.length,
            Songs: found.map((song) => song.Id),
            ImageTags: { Primary: found[0].AlbumPrimaryImageTag },
        });
    }
}

/** Pictures and videos share a library, as Jellyfin's home videos and photos do. */
function addHome(folders, type, title) {
    const group = groupOf(title);
    let place = 0;

    for (const [name, entries] of Object.entries(folders)) {
        const Id = `folder-${slug(name)}`;

        const found = entries.map(([Name, file]) => {
            credit(group, file, Name);
            place++;

            const video = type === 'Video' && { RunTimeTicks: ticksOf(file), Url: videoOf(file) };

            return {
                Id: `${type.toLowerCase()}-${slug(Name)}`,
                Name,
                Type: type,
                MediaType: type,
                ParentId: Id,
                DateCreated: added(place),
                ImageTags: pictureOf(file),
                ...video,
            };
        });

        items.push({
            Id,
            Name: name,
            Type: 'Folder',
            ParentId: 'home',
            IsFolder: true,
            ChildCount: found.length,
            DateCreated: found[0].DateCreated,
            ImageTags: found[0].ImageTags,
        });

        items.push(...found);
    }
}

function addMovies() {
    const group = groupOf('Movies');
    const genres = new Set(movies.flatMap((movie) => movie.genres));
    addLibrary('movies', 'movies', 'Movies');

    movies.forEach((movie, place) => {
        const { name, file, poster, year, overview, people, watched, favorite } = movie;
        const RunTimeTicks = ticksOf(file);
        credit(group, file, name);
        credit(group, poster, `${name}, poster`);

        const position = watched && {
            PlaybackPositionTicks: Math.round(RunTimeTicks * watched),
            PlayedPercentage: watched * 100,
        };

        items.push({
            Id: `movie-${slug(name)}`,
            Name: name,
            Type: 'Movie',
            MediaType: 'Video',
            ParentId: 'movies',
            ProductionYear: year,
            Overview: overview,
            Genres: movie.genres,
            GenreIds: movie.genres.map((genre) => `moviegenre-${slug(genre)}`),
            People: people,
            RunTimeTicks,
            DateCreated: added(place),
            ImageTags: pictureOf(poster),
            Url: videoOf(file),
            Subtitles: subtitlesOf(file),
            UserData: position || favorite ? { ...position, IsFavorite: favorite } : undefined,
        });
    });

    for (const Name of genres) {
        items.push({ Id: `moviegenre-${slug(Name)}`, Name, Type: 'Genre', IsFolder: true });
    }
}

addMusic();
addLibrary('home', 'homevideos', 'Pictures and Videos');
addHome(pictures, 'Photo', 'Pictures');
addHome(videos, 'Video', 'Videos');
addMovies();

const ids = items.map((item) => item.Id);
const twice = ids.filter((id, i) => ids.indexOf(id) !== i);
problems.push(...twice.map((id) => `used twice: ${id}`));

if (problems.length) {
    console.error(problems.join('\n'));
    process.exit(1);
}

const options = await resolveConfig(OUT);
const text = await format(JSON.stringify({ items, credits }), { ...options, parser: 'json' });

if (!process.argv.includes('--check')) {
    writeFileSync(OUT, text);
    console.log(`Wrote ${items.length} items, from ${files.size} files.`);
} else if (readFileSync(OUT, 'utf8') === text) {
    console.log('Every file is still there, and the catalogue is up to date.');
} else {
    console.error('Something changed on Wikimedia Commons. Build the catalogue again.');
    process.exit(1);
}
