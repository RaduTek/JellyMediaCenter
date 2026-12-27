import { getItem } from '../../api/library';
import { Part } from '../../lib/homeLibraries';
import { Library, useLibraries } from '../../lib/libraries';
import { LibraryType } from '../../lib/libraryTypes';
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
const TITLES: Partial<Record<LibraryType, string>> = {
    music: 'music library',
    movies: 'movie library',
    tv: 'show library',
    pictures: 'picture library',
    videos: 'video library',
};

/** Untyped libraries can hold anything; there the chosen type says what to look for. */
const COLLECTIONS: Partial<Record<LibraryType, string>> = {
    movies: 'movies',
    tv: 'tvshows',
    music: 'music',
};

function titleOf(library: Library, all: Library[], part?: Part) {
    const alike = all.filter((other) =>
        part ? other.parts.includes(part) : other.type === library.type,
    );

    const title = TITLES[part ?? library.type];

    return alike.length === 1 && title ? title : library.Name;
}

export function LibraryScreen({
    id,
    part,
    pivot,
    filter,
}: {
    id: string;
    /** Shows only the pictures or only the videos in it. */
    part?: Part;
    pivot?: string;
    filter?: string;
}) {
    const { data: view, error } = useData(`item.${id}`, () => getItem(id));
    const { libraries } = useLibraries();

    const { data: group } = useData(`item.${filter ?? ''}`, () =>
        filter ? getItem(filter) : Promise.resolve(null),
    );

    if (!view) {
        return <Page>{error && <p className="notice">{error}</p>}</Page>;
    }

    const library = libraries?.find((other) => other.Id === id);
    const chosen = library && COLLECTIONS[library.type];
    const contents = view.CollectionType ?? chosen;
    const pivots = pivotsFor(contents, part);
    const active = pivots.find((p) => p.id === pivot) ?? pivots[0];
    const grouped = filter && active.loadGroup;

    // One that is offered as nothing else needs no choice, but is still named after it.
    const only = part ?? (library?.parts.length === 1 ? library.parts[0] : undefined);

    const name = library ? titleOf(library, libraries!, only) : view.Name;
    const title = grouped ? group?.Name : name;
    const query = grouped ? { [active.groupBy!]: filter } : active.only;
    const actions = actionsFor(id, contents, query, only);
    const page = part ?? 'library';

    // Its folders have to know that they are among videos. One that only was given this type may
    // hold other things, which must not be left out there.
    const nothingElse = only === 'videos' && library?.holds.length === 1;

    const tabs = <Tabs tabs={pivots} active={active} onPick={(to) => swap(page, id, to)} />;

    return (
        <Page title={title} actions={actions} header={!grouped && tabs}>
            <TabContents id={`${active.id}.${filter ?? ''}`} at={pivots.indexOf(active)}>
                <Contents
                    cacheKey={`${page}.${id}.${active.id}.${filter ?? ''}`}
                    load={() => (grouped ? active.loadGroup!(id, filter) : active.load(id))}
                    viewId={id}
                    part={nothingElse ? only : part}
                    shape={only === 'videos' ? 'video' : undefined}
                    actions={actions}
                />
            </TabContents>
        </Page>
    );
}
