import { getItem, getItems, getYears } from '../../api/library';
import { Item } from '../../api/types';
import { useLibraries } from '../../lib/libraries';
import { memory } from '../../lib/memory';
import { swap } from '../../lib/router';
import { useData } from '../../lib/useData';
import { Contents } from './Contents';
import { Page } from './Page';
import { TabContents } from './TabContents';
import { Tabs } from './Tabs';
import { actionsFor } from './actions';
import { contentsOf, tabKey, titleOf } from './naming';
import { typeOf } from './pivots';
import { Pivot } from './types';

const tabOf = (year: Item, type: string): Pivot => ({
    id: year.Id,
    label: year.Name,
    load: (parentId) =>
        getItems({
            parentId,
            recursive: true,
            includeItemTypes: type,
            sortBy: 'SortName',
            years: year.Id,
        }),
});

/** What came out in one year. The other years of the library are its tabs. */
export function YearScreen({ id, year }: { id: string; year?: string }) {
    const { data: view, error } = useData(`item.${id}`, () => getItem(id));
    const { libraries } = useLibraries();
    const library = libraries?.find((other) => other.Id === id);
    const contents = view && contentsOf(view, library);
    const type = typeOf(contents);

    // The same list as on the page that leads here, so it is there at once.
    const listKey = tabKey('library', id, 'year');

    const { data: years, error: failed } = useData(type ? listKey : '', () =>
        type ? getYears(id, type) : Promise.resolve(null),
    );

    if (!view || !type || !years) {
        const problem = error ?? failed;

        return <Page>{problem && <p className="notice">{problem}</p>}</Page>;
    }

    const title = titleOf(view, libraries);
    const tabs = years.Items.map((item) => tabOf(item, type));
    const active = tabs.find((tab) => tab.id === year) ?? tabs[0];

    if (!active) {
        return (
            <Page title={title}>
                <p className="notice">There is nothing here yet.</p>
            </Page>
        );
    }

    const actions = actionsFor(id, contents, { years: active.id });

    const pick = (to: string) => {
        const at = tabs.findIndex((tab) => tab.id === to);

        // "Back" leads to the year that was seen last.
        memory.set(listKey, at);
        swap('year', id, to);
    };

    const header = <Tabs tabs={tabs} active={active} onPick={pick} />;

    return (
        <Page title={title} actions={actions} header={header}>
            <TabContents id={active.id} at={tabs.indexOf(active)}>
                <Contents
                    cacheKey={`year.${id}.${active.id}`}
                    load={() => active.load(id)}
                    viewId={id}
                    actions={actions}
                />
            </TabContents>
        </Page>
    );
}
