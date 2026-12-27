import { getItem, getViews } from '../../api/library';
import { swap } from '../../lib/router';
import { useData } from '../../lib/useData';
import { Contents } from './Contents';
import { Page } from './Page';
import { TabContents } from './TabContents';
import { Tabs } from './Tabs';
import { actionsFor } from './actions';
import { pivotsFor } from './pivots';

/**
 * Named after what is in it, like the start menu does; several libraries of a kind go by their own
 * names.
 */
const TITLES: Record<string, string> = {
    music: 'music library',
    movies: 'movie library',
    tvshows: 'tv library',
    homevideos: 'picture library',
};

export function LibraryScreen({
    id,
    pivot,
    filter,
}: {
    id: string;
    pivot?: string;
    filter?: string;
}) {
    const { data: view, error } = useData(`item.${id}`, () => getItem(id));
    const { data: views } = useData('views', getViews);

    const { data: group } = useData(`item.${filter ?? ''}`, () =>
        filter ? getItem(filter) : Promise.resolve(null),
    );

    if (!view) {
        return <Page>{error && <p className="notice">{error}</p>}</Page>;
    }

    const pivots = pivotsFor(view);
    const active = pivots.find((p) => p.id === pivot) ?? pivots[0];
    const grouped = filter && active.loadGroup;
    const alike = views?.Items.filter((v) => v.CollectionType === view.CollectionType);
    const kind = alike?.length === 1 ? TITLES[view.CollectionType ?? ''] : undefined;
    const title = grouped ? group?.Name : kind || view.Name;
    const actions = actionsFor(view, grouped ? { [active.groupBy!]: filter } : active.only);

    const tabs = <Tabs tabs={pivots} active={active} onPick={(to) => swap('library', id, to)} />;

    return (
        <Page title={title} actions={actions} header={!grouped && tabs}>
            <TabContents id={`${active.id}.${filter ?? ''}`} at={pivots.indexOf(active)}>
                <Contents
                    cacheKey={`library.${id}.${active.id}.${filter ?? ''}`}
                    load={() => (grouped ? active.loadGroup!(id, filter) : active.load(id))}
                    viewId={id}
                    actions={actions}
                />
            </TabContents>
        </Page>
    );
}
