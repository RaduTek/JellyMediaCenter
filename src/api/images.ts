import { pictureUrl } from './demo/picture';
import { getSession } from './session';
import { Item } from './types';

function imageUrl(id: string, type: string, tag: string, height: number) {
    const { server, demo } = getSession()!;

    if (demo) {
        return pictureUrl(tag, height);
    }

    return `${server}/Items/${id}/Images/${type}?tag=${tag}&fillHeight=${height}&quality=90`;
}

export function primaryImage(i: Item, height = 480): string | undefined {
    if (i.ImageTags?.Primary) {
        return imageUrl(i.Id, 'Primary', i.ImageTags.Primary, height);
    }

    if (i.AlbumId && i.AlbumPrimaryImageTag) {
        return imageUrl(i.AlbumId, 'Primary', i.AlbumPrimaryImageTag, height);
    }

    if (i.SeriesId && i.SeriesPrimaryImageTag) {
        return imageUrl(i.SeriesId, 'Primary', i.SeriesPrimaryImageTag, height);
    }
}

/** Media elements cannot send headers, so the token travels in the query string. */
export function mediaUrl(path: string, query: Record<string, string> = {}) {
    // The demo gives whole addresses, of files that are open to everybody.
    if (getSession()!.demo) {
        return path;
    }

    const url = new URL(getSession()!.server + path);

    for (const [k, v] of Object.entries(query)) {
        url.searchParams.set(k, v);
    }

    if (!/[?&]api_?key=/i.test(url.search)) {
        url.searchParams.set('ApiKey', getSession()!.token);
    }

    return url.toString();
}
