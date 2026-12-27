import { getItem, getItems, getPlaylistItems } from '../../api/library';
import { Item } from '../../api/types';
import { getPart, Part } from '../../lib/homeLibraries';
import { useData } from '../../lib/useData';
import { Contents } from './Contents';
import { Page } from './Page';

const ORDER = { sortBy: 'IsFolder,SortName' };

function load(folder: Item, part?: Part) {
    // Playlists have an order of their own.
    if (folder.Type === 'Playlist') {
        return getPlaylistItems(folder.Id);
    }

    if (part) {
        return getPart(folder.Id, part, ORDER);
    }

    return getItems({ parentId: folder.Id, ...ORDER });
}

interface Props {
    id: string;
    /** Shows only the pictures or only the videos in it. */
    part?: Part;
}

export function FolderScreen({ id, part }: Props) {
    const { data: folder, error } = useData(`item.${id}`, () => getItem(id));

    if (!folder) {
        return <Page>{error && <p className="notice">{error}</p>}</Page>;
    }

    return (
        <Page title={folder.Name}>
            <Contents
                cacheKey={`folder.${id}.${part ?? ''}`}
                load={() => load(folder, part)}
                viewId={id}
                part={part}
            />
        </Page>
    );
}
