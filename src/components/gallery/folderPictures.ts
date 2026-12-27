import { getItems } from '../../api/library';
import { onSession } from '../../api/session';
import { Item } from '../../api/types';

const VIDEOS = 'Video,Movie,Episode,MusicVideo';

/** One large and two small ones. */
export const COUNT = 3;

/** Asked for once only: tiles come and go all the time while the wall moves. */
const asked = new Map<string, Promise<Item[]>>();
onSession(() => asked.clear());

async function ask(folderId: string) {
    const list = await getItems({
        parentId: folderId,
        recursive: true,
        includeItemTypes: VIDEOS,
        imageTypes: 'Primary',
        sortBy: 'SortName',
        limit: COUNT,
    });

    return list.Items;
}

/** The first few videos with a picture in a folder, or in the folders inside of it. */
export function folderPictures(folderId: string) {
    const known = asked.get(folderId);

    if (known) {
        return known;
    }

    const answer = ask(folderId);
    asked.set(folderId, answer);
    // It is tried again the next time.
    answer.catch(() => asked.delete(folderId));

    return answer;
}
