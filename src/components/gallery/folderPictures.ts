import { getItems } from '../../api/library';
import { onSession } from '../../api/session';
import { Item } from '../../api/types';
import { Part } from '../../lib/homeLibraries';

const VIDEOS = 'Video,Movie,Episode,MusicVideo';
const PICTURES = 'Photo';
const BOTH = `${PICTURES},${VIDEOS}`;

/** One large and two small ones. */
export const COUNT = 3;

/** Asked for once only: tiles come and go all the time while the wall moves. */
const asked = new Map<string, Promise<Item[]>>();
onSession(() => asked.clear());

function typesFor(part?: Part) {
    if (part === 'pictures') {
        return PICTURES;
    }

    if (part === 'videos') {
        return VIDEOS;
    }

    return BOTH;
}

async function ask(folderId: string, part?: Part) {
    const list = await getItems({
        parentId: folderId,
        recursive: true,
        includeItemTypes: typesFor(part),
        imageTypes: 'Primary',
        sortBy: 'SortName',
        limit: COUNT,
    });

    return list.Items;
}

/** The first few photos or videos with a picture in a folder, or in the folders inside of it. */
export function folderPictures(folderId: string, part?: Part) {
    const key = `${folderId}.${part ?? ''}`;
    const known = asked.get(key);

    if (known) {
        return known;
    }

    const answer = ask(folderId, part);
    asked.set(key, answer);
    // It is tried again the next time.
    answer.catch(() => asked.delete(key));

    return answer;
}
