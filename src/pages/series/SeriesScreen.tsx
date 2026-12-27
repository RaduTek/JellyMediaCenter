import { getItem, getNextUp, getSeasons } from '../../api/library';
import { swap } from '../../lib/router';
import { useData } from '../../lib/useData';
import { Episodes } from './Episodes';
import { SeriesBackdrop } from './SeriesBackdrop';

export function SeriesScreen({ id, seasonId }: { id: string; seasonId?: string }) {
    const { data: series, error } = useData(`item.${id}`, () => getItem(id));
    const { data: seasons } = useData(`seasons.${id}`, () => getSeasons(id));

    const { data: nextUp } = useData(`nextup.${id}`, () =>
        getNextUp(id).catch(() => ({ Items: [], TotalRecordCount: 0 })),
    );

    // Without a chosen season, open the one that holds the next unwatched episode.
    const next = nextUp?.Items[0];
    const current = seasons?.Items.find((s) => s.Id === next?.SeasonId) ?? seasons?.Items[0];
    const season = seasonId ?? (nextUp && current?.Id);

    if (!series) {
        return <main className="screen">{error && <p className="notice">{error}</p>}</main>;
    }

    return (
        <main className="screen library series">
            <SeriesBackdrop item={series} />
            <h1>{series.Name}</h1>
            <nav className="pivots">
                {seasons?.Items.map((s) => (
                    <button
                        key={s.Id}
                        data-nav
                        className={s.Id === season ? 'active' : ''}
                        onClick={() => swap('series', id, s.Id)}
                    >
                        {s.Name.toLowerCase()}
                    </button>
                ))}
            </nav>
            {season && (
                <Episodes key={season} seriesId={id} seasonId={season} preferred={next?.Id} />
            )}
            {seasons?.Items.length === 0 && <p className="notice">There are no episodes yet.</p>}
        </main>
    );
}
