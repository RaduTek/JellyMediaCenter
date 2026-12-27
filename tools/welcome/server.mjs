import { draw } from './art.mjs';

/** Answers what the app asks a Jellyfin server, with an invented library. */
export const SERVER = 'http://jellyfin.invalid';

export const SESSION = {
    server: SERVER,
    serverName: 'Living Room',
    userId: 'user',
    userName: 'demo',
    token: 'token',
};

const TICKS = 1e7;

const MOVIES = [
    'The Last Ridge',
    'Midnight Avenue',
    'Rings of Hesper',
    'Harbour Light',
    'Pinewood',
    'North of Nowhere',
    'City of Rain',
    'Orbit',
    'Slow Tide',
    'The Clearing',
    'Amber Peaks',
    'Rooftops',
    'Far Side',
    'Salt and Sail',
    'Evergreen',
    'High Country',
    'Neon Hours',
    'Second Moon',
    'The Crossing',
    'Whispering Firs',
    'Red Summit',
    'Skyline',
    'Gravity Well',
    'Low Water',
];

const ALBUMS = [
    'Paper Suns',
    'Night Bus',
    'Satellites',
    'Driftwood',
    'Moss',
    'Radio Days',
    'Echoes',
    'Building Blocks',
];

const PHOTOS = ['Alps', 'Downtown', 'Night sky', 'Regatta', 'Cabin', 'Hiking', 'Old town'];

const userData = { PlaybackPositionTicks: 0, Played: false, IsFavorite: false };

const pictures = (id) => ({ ImageTags: { Primary: id }, BackdropImageTags: [id] });

const views = [
    ['movies', 'movies', 'Movies'],
    ['shows', 'tvshows', 'Shows'],
    ['music', 'music', 'Music'],
    ['pictures', 'homevideos', 'Pictures'],
].map(([Id, CollectionType, Name]) => ({
    Id,
    CollectionType,
    Name,
    Type: 'CollectionFolder',
    IsFolder: true,
    UserData: userData,
}));

const movies = MOVIES.map((Name, i) => ({
    Id: `movie${i}`,
    Name,
    Type: 'Movie',
    MediaType: 'Video',
    ProductionYear: 1994 + ((i * 7) % 30),
    OfficialRating: 'PG',
    CommunityRating: 6.4 + ((i * 5) % 28) / 10,
    RunTimeTicks: (88 + ((i * 11) % 50)) * 60 * TICKS,
    Genres: ['Adventure', 'Drama'],
    Overview:
        'A guide who has not left her valley in twenty years takes one last party across the ' +
        'mountains, and finds the pass is not where the maps say it should be.',
    UserData: userData,
    ...pictures(`movie${i}`),
}));

const albums = Array.from({ length: 40 }, (_, i) => ({
    Id: `album${i}`,
    Name: ALBUMS[i % ALBUMS.length],
    Type: 'MusicAlbum',
    IsFolder: true,
    AlbumArtist: 'The Lanterns',
    ProductionYear: 1985 + i,
    UserData: userData,
    ...pictures(`album${i}`),
}));

const songs = ['Paper Suns', 'Long Way Down', 'Kite'].map((Name, i) => ({
    Id: `song${i}`,
    Name,
    Type: 'Audio',
    MediaType: 'Audio',
    AlbumId: 'album5',
    Album: 'Radio Days',
    AlbumArtist: 'The Lanterns',
    AlbumPrimaryImageTag: 'album5',
    ProductionYear: 1990,
    RunTimeTicks: 263 * TICKS,
    UserData: userData,
}));

const photos = Array.from({ length: 24 }, (_, i) => ({
    Id: `photo${i}`,
    Name: PHOTOS[i % PHOTOS.length],
    Type: 'Photo',
    MediaType: 'Photo',
    UserData: userData,
    ...pictures(`photo${i}`),
}));

const everything = [...views, ...movies, ...albums, ...songs, ...photos];

function itemsFor(query) {
    const type = query.get('includeItemTypes');

    // The pictures are all there is beside movies, shows and music.
    if (type === 'Video' || type === 'Playlist') {
        return [];
    }

    if (type === 'Audio') {
        return songs;
    }

    if (type === 'MusicAlbum' || query.get('parentId') === 'music') {
        return albums;
    }

    return query.get('parentId') === 'pictures' ? photos : movies;
}

function answer(path, query) {
    const list = (Items) => ({ Items, TotalRecordCount: Items.length });

    if (path === '/UserViews') {
        return list(views);
    }

    if (path === '/Items') {
        return list(itemsFor(query));
    }

    if (path.endsWith('/PlaybackInfo')) {
        return {
            PlaySessionId: 'session',
            MediaSources: [{ Id: 'source', SupportsDirectPlay: true, MediaStreams: [] }],
        };
    }

    const item = everything.find(({ Id }) => path === `/Items/${Id}`);

    return item ?? list([]);
}

function picture(id) {
    const number = Number(/\d+$/.exec(id)?.[0] ?? 0);
    const item = everything.find(({ Id }) => Id === id);

    if (id.startsWith('movie')) {
        return draw({ seed: number, w: 400, h: 600, title: item.Name });
    }

    if (id.startsWith('album')) {
        return draw({ seed: number + 100, w: 400, h: 400, album: true });
    }

    return draw({ seed: number + 50, w: 640, h: 480 });
}

/** Four minutes of silence. */
function silence() {
    const rate = 8000;
    const length = rate * 263;
    const file = Buffer.alloc(44 + length, 128);
    file.write('RIFF', 0);
    file.writeUInt32LE(36 + length, 4);
    file.write('WAVEfmt ', 8);
    file.writeUInt32LE(16, 16);
    file.writeUInt16LE(1, 20);
    file.writeUInt16LE(1, 22);
    file.writeUInt32LE(rate, 24);
    file.writeUInt32LE(rate, 28);
    file.writeUInt16LE(1, 32);
    file.writeUInt16LE(8, 34);
    file.write('data', 36);
    file.writeUInt32LE(length, 40);

    return file;
}

/** For Playwright's "route". */
export function serve(route) {
    const { pathname, searchParams } = new URL(route.request().url());

    const headers = {
        'access-control-allow-origin': '*',
        'access-control-allow-headers': '*',
        'access-control-allow-methods': '*',
    };

    const [, folder, id, kind] = pathname.split('/');

    if (folder === 'Items' && kind === 'Images') {
        return route.fulfill({ headers, contentType: 'image/svg+xml', body: picture(id) });
    }

    if (folder === 'Audio') {
        return route.fulfill({ headers, contentType: 'audio/wav', body: silence() });
    }

    return route.fulfill({ headers, json: answer(pathname, searchParams) });
}
