import { getItem, getPlaylistItems } from '../../api/library';
import { Part } from '../../lib/homeLibraries';
import { swap } from '../../lib/router';
import { useData } from '../../lib/useData';
import { Contents } from './Contents';
import { Page } from './Page';
import { TabContents } from './TabContents';
import { Tabs } from './Tabs';
import { pivotsFor } from './pivots';

interface Props {
    id: string;
    /** Shows only the pictures or only the videos in it. */
    part?: Part;
    pivot?: string;
}

export function FolderScreen({ id, part, pivot }: Props) {
    const { data: folder, error } = useData(`item.${id}`, () => getItem(id));

    if (!folder) {
        return <Page>{error && <p className="notice">{error}</p>}</Page>;
    }

    // Playlists have an order of their own.
    if (folder.Type === 'Playlist') {
        return (
            <Page title={folder.Name}>
                <Contents
                    cacheKey={`folder.${id}.${part ?? ''}`}
                    load={() => getPlaylistItems(folder.Id)}
                    viewId={id}
                    part={part}
                />
            </Page>
        );
    }

    const pivots = pivotsFor(undefined, part);
    const active = pivots.find((p) => p.id === pivot) ?? pivots[0];

    const pick = (to: string) => {
        if (part) {
            swap('folder', id, part, to);
        } else {
            swap('folder', id, to);
        }
    };

    const tabs = <Tabs tabs={pivots} active={active} onPick={pick} />;

    return (
        <Page title={folder.Name} header={tabs}>
            <TabContents id={active.id} at={pivots.indexOf(active)}>
                <Contents
                    cacheKey={`folder.${id}.${part ?? ''}.${active.id}`}
                    load={() => active.load(folder.Id)}
                    viewId={id}
                    part={part}
                />
            </TabContents>
        </Page>
    );
}
