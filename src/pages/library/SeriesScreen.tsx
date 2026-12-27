import { getEpisodes, getItem, getNextUp, getSeasons } from '../../api/library';
import { Item } from '../../api/types';
import { swap } from '../../lib/router';
import { useData } from '../../lib/useData';
import { Contents } from './Contents';
import { Page } from './Page';
import { TabContents } from './TabContents';
import { Tabs } from './Tabs';
import { seriesActions } from './actions';
import { Pivot } from './types';

const tabOf = (season: Item): Pivot => ({
    id: season.Id,
    label: season.Name,
    load: (seriesId) => getEpisodes(seriesId, { seasonId: season.Id }),
});

/** The seasons of a series are its tabs, each with a list of its episodes. */
export function SeriesScreen({ id, seasonId }: { id: string; seasonId?: string }) {
    const { data: series, error } = useData(`item.${id}`, () => getItem(id));
    const { data: seasons, error: failed } = useData(`seasons.${id}`, () => getSeasons(id));

    const { data: nextUp } = useData(`nextup.${id}`, () =>
        getNextUp(id).catch(() => ({ Items: [], TotalRecordCount: 0 })),
    );

    // It decides on the season and the episode to begin with.
    if (!series || !seasons || !nextUp) {
        const problem = error ?? failed;

        return <Page title={series?.Name}>{problem && <p className="notice">{problem}</p>}</Page>;
    }

    const actions = seriesActions(id);
    const tabs = seasons.Items.map(tabOf);
    const next = nextUp.Items[0];
    const tabWith = (season?: string) => tabs.find((tab) => tab.id === season);
    const active = tabWith(seasonId) ?? tabWith(next?.SeasonId) ?? tabs[0];

    if (!active) {
        return (
            <Page title={series.Name} actions={actions}>
                <p className="notice">There are no episodes yet.</p>
            </Page>
        );
    }

    const header = <Tabs tabs={tabs} active={active} onPick={(to) => swap('series', id, to)} />;

    return (
        <Page title={series.Name} actions={actions} header={header}>
            <TabContents id={active.id} at={tabs.indexOf(active)}>
                <Contents
                    cacheKey={`season.${active.id}`}
                    load={() => active.load(id)}
                    viewId=""
                    actions={actions}
                    shape="episode"
                    startId={next?.Id}
                />
            </TabContents>
        </Page>
    );
}
