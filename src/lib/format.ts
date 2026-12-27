import { TICKS } from '../api/constants';
import { Item } from '../api/types';

export function clock(seconds: number) {
    const s = Math.max(0, Math.floor(seconds || 0));
    const mm = Math.floor(s / 60) % 60;
    const ss = String(s % 60).padStart(2, '0');
    const h = Math.floor(s / 3600);

    if (!h) {
        return `${mm}:${ss}`;
    }

    return `${h}:${String(mm).padStart(2, '0')}:${ss}`;
}

export function minutes(i: Item) {
    if (!i.RunTimeTicks) {
        return '';
    }

    const length = Math.round(i.RunTimeTicks / TICKS / 60);

    return `${Math.max(1, length)} min`;
}

export function airDate(i: Item) {
    if (!i.PremiereDate) {
        return '';
    }

    return new Date(i.PremiereDate).toLocaleDateString(undefined, { dateStyle: 'medium' });
}

export function episodeCode(i: Item) {
    if (i.IndexNumber == null) {
        return '';
    }

    const season = i.ParentIndexNumber != null ? `S${i.ParentIndexNumber} ` : '';

    return `${season}E${i.IndexNumber}`;
}

const unwatched = (i: Item) =>
    i.UserData?.UnplayedItemCount ? `${i.UserData.UnplayedItemCount} unwatched` : '';

function trackCount(i: Item) {
    if (!i.ChildCount) {
        return '';
    }

    return `${i.ChildCount} ${i.ChildCount === 1 ? 'track' : 'tracks'}`;
}

const length = (i: Item) => (i.RunTimeTicks ? clock(i.RunTimeTicks / TICKS) : '');

/** Second line under a title: whatever identifies this kind of item best. */
export function subtitle(i: Item): string {
    switch (i.Type) {
        case 'Episode':
            return [i.SeriesName, episodeCode(i), airDate(i)].filter(Boolean).join('  |  ');
        case 'MusicAlbum':
        case 'Audio':
            return [i.AlbumArtist, i.ProductionYear].filter(Boolean).join('  |  ');
        case 'Series':
            return [i.ProductionYear, i.OfficialRating, unwatched(i)].filter(Boolean).join('  |  ');
        default:
            return [i.ProductionYear, i.OfficialRating, minutes(i)].filter(Boolean).join('  |  ');
    }
}

const join = (...parts: (string | number | undefined | false)[]) =>
    parts.filter(Boolean).join('   ');

/** The two lines under a title in a gallery. */
export function facts(i: Item): [string, string] {
    switch (i.Type) {
        case 'MusicAlbum':
            return [i.AlbumArtist ?? '', join(trackCount(i), length(i), i.ProductionYear)];
        case 'Playlist':
            return [join(trackCount(i), length(i)), ''];
        case 'Audio':
            return [i.AlbumArtist ?? '', join(i.Album, length(i), i.ProductionYear)];
        case 'Episode':
            return [i.SeriesName ?? '', join(episodeCode(i), airDate(i), minutes(i))];
        case 'Series':
            return [join(i.ProductionYear, i.OfficialRating), unwatched(i)];
        default:
            return [join(i.ProductionYear, i.OfficialRating), minutes(i)];
    }
}

/** The same for an episode on the page of its series, which needs no name there. */
export function episodeFacts(i: Item): [string, string] {
    const overview = i.Overview?.replace(/\s+/g, ' ') ?? '';

    return [join(episodeCode(i), airDate(i), minutes(i)), overview];
}
