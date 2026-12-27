import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { getAlbumArtists, getGenres, getItem, getItems, getNextUp, getResume, getViews, Item, ItemList } from './api';
import { Entry } from './ContextMenu';
import { Gallery } from './Gallery';
import { gestures } from './glide';
import { unit } from './input';
import { DIRS, go, memory, moveFocus, swap } from './nav';
import { sound } from './sound';
import { open, playAll, playVideo, useData } from './util';

type Query = Record<string, string | number | boolean | undefined>;
interface Pivot {
  id: string;
  label: string;
  load: (viewId: string) => Promise<ItemList>;
  /** Loads the contents of one entry of this pivot, for groupings such as genre. */
  loadGroup?: (viewId: string, groupId: string) => Promise<ItemList>;
  /** The query parameter that picks such a group. */
  groupBy?: string;
  /** What this pivot leaves out, so that "play all" does too. */
  only?: Query;
}

const sorted = (types: string, query: Query) => (parentId: string) => getItems({ parentId, recursive: true, includeItemTypes: types, ...query });

function pivotsFor(view: Item): Pivot[] {
  const video = (type: string): Pivot[] => [
    { id: 'title', label: 'title', load: sorted(type, { sortBy: 'SortName' }) },
    {
      id: 'genres',
      label: 'genre',
      groupBy: 'genreIds',
      load: (v) => getGenres(v, false),
      loadGroup: (v, g) => sorted(type, { sortBy: 'SortName', genreIds: g })(v),
    },
    { id: 'year', label: 'year', load: sorted(type, { sortBy: 'ProductionYear,SortName', sortOrder: 'Descending' }) },
    { id: 'added', label: 'date added', load: sorted(type, { sortBy: 'DateCreated', sortOrder: 'Descending' }) },
    { id: 'unwatched', label: 'unwatched', load: sorted(type, { sortBy: 'SortName', isPlayed: false }), only: { isPlayed: false } },
    { id: 'favorites', label: 'favorites', load: sorted(type, { sortBy: 'SortName', isFavorite: true }), only: { isFavorite: true } },
  ];
  switch (view.CollectionType) {
    case 'movies':
      return video('Movie');
    case 'tvshows':
      return video('Series');
    case 'music':
      return [
        { id: 'albums', label: 'albums', load: sorted('MusicAlbum', { sortBy: 'SortName' }) },
        {
          id: 'artists',
          label: 'artists',
          groupBy: 'albumArtistIds',
          load: getAlbumArtists,
          loadGroup: (v, a) => sorted('MusicAlbum', { sortBy: 'ProductionYear,SortName', albumArtistIds: a })(v),
        },
        {
          id: 'genres',
          label: 'genres',
          groupBy: 'genreIds',
          load: (v) => getGenres(v, true),
          loadGroup: (v, g) => sorted('MusicAlbum', { sortBy: 'SortName', genreIds: g })(v),
        },
        { id: 'added', label: 'date added', load: sorted('MusicAlbum', { sortBy: 'DateCreated', sortOrder: 'Descending' }) },
      ];
    default:
      return [
        { id: 'title', label: 'title', load: (parentId) => getItems({ parentId, sortBy: 'IsFolder,SortName' }) },
        { id: 'added', label: 'date added', load: (parentId) => getItems({ parentId, sortBy: 'DateCreated', sortOrder: 'Descending' }) },
      ];
  }
}

type ActionIcon = 'play' | 'search' | 'continue';
interface PageAction {
  label: string;
  icon: ActionIcon;
  run: () => void;
}
const ICONS: Record<ActionIcon, React.ReactNode> = {
  play: <path d="M7 4.5v11l9-5.500z" />,
  search: <path d="M8.500 3.500a5 5 0 1 0 0 10a5 5 0 1 0 0-10M12.200 12.200l5 5" fill="none" stroke="currentColor" strokeWidth="2.200" />,
  continue: (
    <>
      <path d="M4 4.500v11h2.400v-11z" />
      <path d="M8.500 4.500v11l8.500-5.500z" />
    </>
  ),
};
const searchFor = (kind: string): PageAction => ({ label: 'search', icon: 'search', run: () => go('search', kind) });
const continueWatching = (kind: string): PageAction => ({ label: 'continue watching', icon: 'continue', run: () => go('continue', kind) });

/** At most three fit above the tabs. */
function actionsFor(view: Item, query?: Query): PageAction[] {
  const all = (type: 'Audio' | 'Movie'): PageAction => ({
    label: 'play all',
    icon: 'play',
    run: () => void playAll(view.Id, type, query as Record<string, string>),
  });
  switch (view.CollectionType) {
    case 'music':
      return [all('Audio'), searchFor('music')];
    case 'movies':
      return [all('Movie'), continueWatching('movies'), searchFor('movies')];
    case 'tvshows':
      return [continueWatching('tv'), searchFor('tv')];
    case 'homevideos':
    case 'photos':
      return [searchFor('pictures')];
    default:
      return [searchFor('all')];
  }
}

/** Tabs and their contents travel together. */
const TRAVEL = { duration: 600, easing: 'cubic-bezier(.3, .1, .15, 1)' };
/** How far contents fly, in layout pixels: half the screen. */
const FLIGHT = 683;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The selected tab always stands in the same place, above the first column; the row of tabs slides past it. */
function Tabs(p: { tabs: Pivot[]; active: Pivot; onPick: (id: string) => void }) {
  const box = useRef<HTMLElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const at = p.tabs.indexOf(p.active);
  /** Where the last key press went; the page itself follows a moment later. */
  const here = useRef(at);
  /** What the tabs looked like just before a change: distance from the fixed place, and text size. */
  const before = useRef<{ x: number; size: number }[]>([]);
  const moving = useRef<Animation[]>([]);
  const shownAt = useRef(at);

  const tabs = () => [...strip.current!.children] as HTMLElement[];
  const sizeOf = (i: number, active: number) => (i === active ? 1.18 : 1);
  const look = () => {
    const nav = box.current!.getBoundingClientRect();
    const zoom = nav.height / box.current!.offsetHeight;
    before.current = tabs().map((e, i) => {
      const r = e.getBoundingClientRect();
      return { x: (r.left - nav.left) / zoom, size: (r.height / zoom / e.offsetHeight) * sizeOf(i, shownAt.current) };
    });
  };
  const place = () => {
    // The size watcher may still call once after the tabs are gone.
    if (!strip.current) return;
    strip.current.style.transform = `translateX(calc(${-tabs()[here.current].offsetLeft / unit()} * var(--u)))`;
  };

  useLayoutEffect(() => {
    here.current = at;
    place();
    if (shownAt.current === at) return;
    shownAt.current = at;
    const all = tabs();
    if (box.current!.contains(document.activeElement)) all[at].focus({ preventScroll: true });
    moving.current.forEach((a) => a.cancel());
    if (still() || !before.current.length) return;
    box.current!.dataset.moved = ''; // from now on the arrows wait for the tab to arrive
    moving.current = all.map((e, i) => {
      const { x, size } = before.current[i];
      return e.animate({ translate: [`${x - (e.offsetLeft - all[at].offsetLeft)}px`, '0px'], scale: [String(size / sizeOf(i, at)), '1'] }, TRAVEL);
    });
  }, [at]);

  // Text changes width when its font arrives or the window is resized.
  useEffect(() => {
    const watch = new ResizeObserver(place);
    watch.observe(strip.current!);
    return () => watch.disconnect();
  }, []);

  const pick = (to: number) => {
    if (to < 0 || to >= p.tabs.length || to === here.current) return;
    look();
    here.current = to;
    void sound('move');
    p.onPick(p.tabs[to].id);
  };
  const live = useRef(pick);
  live.current = pick;
  useEffect(() => {
    let used = 0;
    return gestures(box.current!, {
      begin: () => (used = 0),
      move: (_axis, travelled) => {
        const steps = Math.trunc(travelled / (110 * unit()));
        if (steps === used) return;
        live.current(here.current + Math.sign(steps - used));
        used = steps;
      },
      end: () => {},
      notch: (_axis, dir) => live.current(here.current + dir),
    });
  }, []);

  return (
    <nav
      className="lib-tabs"
      ref={box}
      data-group
      onKeyDown={(e) => {
        const dir = DIRS[e.key];
        if (dir !== 'left' && dir !== 'right') return;
        e.preventDefault();
        pick(here.current + (dir === 'left' ? -1 : 1));
      }}
    >
      <div className="lib-strip" ref={strip}>
        {p.tabs.map((t, i) => (
          <button
            key={t.id}
            data-nav
            data-current={i === at || undefined}
            className={i === at ? 'active' : ''}
            onClick={() => (i === at ? moveFocus('down') : pick(i))}
          >
            {t.label}
          </button>
        ))}
      </div>
    </nav>
  );
}

/** Which way the tabs went to get here: 1 to a later tab, -1 to an earlier one, 0 when just arriving. */
const Way = createContext(0);

/** Contents of a tab fly in from the side the tabs come from, once they are loaded. */
function FlyIn(p: { children: React.ReactNode }) {
  const way = useContext(Way);
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!way || still()) return;
    const a = box.current!.animate({ translate: [`${way * FLIGHT * unit()}px`, '0px'], opacity: [0, 1] }, TRAVEL);
    return () => a.cancel();
    // Only on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="lib-layer" ref={box}>
      {p.children}
    </div>
  );
}

/** One tab's contents; "away" is the way the tabs went when it was left. */
function Layer(p: { away: number; onGone: () => void; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const flight = useRef<Animation>(undefined);
  const gone = useRef(p.onGone);
  gone.current = p.onGone;
  useLayoutEffect(() => {
    const el = box.current!;
    if (!p.away && !flight.current) return;
    // Returning to a tab that is still on its way out turns it around where it is.
    const { translate, opacity } = getComputedStyle(el);
    const from = { translate: translate === 'none' ? '0px' : translate, opacity };
    flight.current?.cancel();
    const to = p.away ? { translate: `${-p.away * FLIGHT * unit()}px`, opacity: 0 } : { translate: '0px', opacity: 1 };
    const a = el.animate([from, to], { ...TRAVEL, duration: still() ? 0 : TRAVEL.duration, fill: p.away ? 'forwards' : 'none' });
    if (p.away) a.onfinish = () => gone.current();
    flight.current = a;
  }, [p.away]);
  return (
    <div className="lib-layer" ref={box} inert={!!p.away}>
      {p.children}
    </div>
  );
}

/** Keeps the contents of the tabs that were just left for as long as they take to fly out. */
function TabContents(p: { id: string; at: number; children: React.ReactNode }) {
  const [now, setNow] = useState({ id: p.id, at: p.at, way: 0 });
  const [left, setLeft] = useState<{ id: string; way: number; node: React.ReactNode }[]>([]);
  const node = useRef(p.children);
  if (now.id !== p.id) {
    const way = Math.sign(p.at - now.at);
    // Going into a genre and the like is no change of tab, it just replaces what was there.
    setLeft(way ? [...left.filter((l) => l.id !== p.id), { id: now.id, way, node: node.current }] : []);
    setNow({ id: p.id, at: p.at, way });
  }
  useLayoutEffect(() => {
    node.current = p.children;
  });
  return (
    <>
      {[...left, { id: p.id, way: 0, node: p.children }].map((l) => (
        <Layer key={l.id} away={l.way} onGone={() => setLeft((all) => all.filter((o) => o.id !== l.id))}>
          <Way value={now.way}>{l.node}</Way>
        </Layer>
      ))}
    </>
  );
}

/** The one layout shared by everything that shows a wall of covers. */
function Page(p: { title?: string; actions?: PageAction[]; header?: React.ReactNode; children: React.ReactNode }) {
  return (
    <main className="screen lib">
      <div className="lib-stage">
        {p.children}
        <header className="lib-head">
          <h1>{p.title?.toLowerCase() ?? ' '}</h1>
          <div className="lib-actions" onKeyDown={(e) => /^Arrow(Left|Right)$/.test(e.key) && e.preventDefault()}>
            {p.actions?.slice(0, 3).map((a) => (
              <button key={a.label} data-nav onClick={a.run}>
                <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden>
                  {ICONS[a.icon]}
                </svg>
                {a.label}
              </button>
            ))}
          </div>
          {p.header}
        </header>
      </div>
    </main>
  );
}

/** The page's actions as they are written on the context menu. */
const asEntry = (a: PageAction): Entry => ({ label: a.label[0].toUpperCase() + a.label.slice(1), run: a.run });

function Contents(p: { cacheKey: string; load: () => Promise<ItemList>; viewId: string; actions?: PageAction[]; onOpen?: (i: Item) => void }) {
  const { data, error } = useData(p.cacheKey, p.load);
  if (!data) return error ? <p className="notice">{error}</p> : <p className="loading">Loading</p>;
  if (!data.Items.length)
    return (
      <FlyIn>
        <p className="notice">There is nothing here yet.</p>
      </FlyIn>
    );
  return (
    <FlyIn>
      <Gallery
        key={p.cacheKey}
        memoryKey={p.cacheKey}
        items={data.Items}
        onOpen={p.onOpen ?? ((i) => open(i, p.viewId))}
        viewId={p.viewId}
        library={p.actions?.map(asEntry)}
      />
    </FlyIn>
  );
}

/** Named after what is in it, like the start menu does; several libraries of a kind go by their own names. */
const TITLES: Record<string, string> = { music: 'music library', movies: 'movie library', tvshows: 'tv library', homevideos: 'picture library' };

export function LibraryScreen({ id, pivot, filter }: { id: string; pivot?: string; filter?: string }) {
  const { data: view, error } = useData(`item.${id}`, () => getItem(id));
  const { data: views } = useData('views', getViews);
  const { data: group } = useData(`item.${filter ?? ''}`, () => (filter ? getItem(filter) : Promise.resolve(null)));
  if (!view) return <Page>{error && <p className="notice">{error}</p>}</Page>;
  const pivots = pivotsFor(view);
  const active = pivots.find((p) => p.id === pivot) ?? pivots[0];
  const grouped = filter && active.loadGroup;
  const alone = views?.Items.filter((v) => v.CollectionType === view.CollectionType).length === 1;
  const title = grouped ? group?.Name : (alone && TITLES[view.CollectionType ?? '']) || view.Name;
  const actions = actionsFor(view, grouped ? { [active.groupBy!]: filter } : active.only);
  return (
    <Page
      title={title}
      actions={actions}
      header={!grouped && <Tabs tabs={pivots} active={active} onPick={(to) => swap('library', id, to)} />}
    >
      <TabContents id={`${active.id}.${filter ?? ''}`} at={pivots.indexOf(active)}>
        {' '}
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

export function FolderScreen({ id }: { id: string }) {
  const { data: folder } = useData(`item.${id}`, () => getItem(id));
  return (
    <Page title={folder?.Name}>
      <Contents cacheKey={`folder.${id}`} load={() => getItems({ parentId: id, sortBy: 'IsFolder,SortName' })} viewId={id} />
    </Page>
  );
}

const SEARCH: Record<string, { title: string; types: string }> = {
  movies: { title: 'search: movies', types: 'Movie' },
  tv: { title: 'search: tv', types: 'Series,Episode' },
  music: { title: 'search: music', types: 'MusicAlbum,MusicArtist,Audio' },
  pictures: { title: 'search: pictures', types: 'Photo,PhotoAlbum,Video' },
  all: { title: 'search', types: 'Movie,Series,Episode,MusicAlbum,MusicArtist,Video' },
};
const lastTerms: Record<string, string> = {};

export function SearchScreen({ kind = 'all' }: { kind?: string }) {
  const { title, types } = SEARCH[kind] ?? SEARCH.all;
  const [text, setText] = useState(lastTerms[kind] ?? '');
  const [term, setTerm] = useState(text);
  const [returning] = useState(() => text !== '');
  useEffect(() => {
    const t = setTimeout(() => setTerm(text.trim()), 300);
    return () => clearTimeout(t);
  }, [text]);
  useEffect(() => {
    if (term !== (lastTerms[kind] ?? '')) memory.delete(`search.${kind}`);
    lastTerms[kind] = term;
  }, [term, kind]);
  const { data, error } = useData(`search.${kind}.${term}`, () =>
    term ? getItems({ searchTerm: term, recursive: true, limit: 60, includeItemTypes: types }) : Promise.resolve({ Items: [], TotalRecordCount: 0 }),
  );
  return (
    <Page
      title={title}
      header={
        <input
          className="lib-input"
          data-nav
          data-autofocus
          autoFocus={!returning}
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-label="Search"
        />
      }
    >
      {error && <p className="notice">{error}</p>}
      {term && data?.Items.length === 0 && <p className="notice">Nothing matches “{term}”.</p>}
      {!!data?.Items.length && (
        <Gallery key={term} memoryKey={`search.${kind}`} items={data.Items} autoFocus={returning && term === text.trim()} onOpen={(i) => open(i)} />
      )}
    </Page>
  );
}

/** Half-watched items, followed for TV by the next episode of each series. */
export function ContinueScreen({ kind }: { kind: string }) {
  const tv = kind === 'tv';
  const load = async (): Promise<ItemList> => {
    const [resume, next] = await Promise.all([getResume(), tv ? getNextUp() : null]);
    const mine = resume.Items.filter((i) => (i.Type === 'Episode') === tv);
    const seen = new Set(mine.map((i) => i.Id));
    const Items = [...mine, ...(next?.Items ?? []).filter((i) => !seen.has(i.Id))];
    return { Items, TotalRecordCount: Items.length };
  };
  return (
    <Page title="continue watching">
      <Contents cacheKey={`continue.${kind}`} load={load} viewId="" onOpen={(i) => void playVideo(i)} />
    </Page>
  );
}
