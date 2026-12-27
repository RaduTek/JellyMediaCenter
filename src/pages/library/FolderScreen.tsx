import { getItem, getItems } from '../../api/library';
import { useData } from '../../lib/useData';
import { Contents } from './Contents';
import { Page } from './Page';

export function FolderScreen({ id }: { id: string }) {
    const { data: folder } = useData(`item.${id}`, () => getItem(id));

    return (
        <Page title={folder?.Name}>
            <Contents
                cacheKey={`folder.${id}`}
                load={() => getItems({ parentId: id, sortBy: 'IsFolder,SortName' })}
                viewId={id}
            />
        </Page>
    );
}
