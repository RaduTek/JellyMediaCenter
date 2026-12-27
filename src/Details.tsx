import { useEffect, useRef, useState } from 'react';
import { backdropImage, getEpisodes, getItem, getNextUp, getSeasons, Item, primaryImage, setPlayed } from './api';
import { menuFor } from './ContextMenu';
import { afterSwoosh } from './press';
import { back, memory, swap } from './nav';
import { airDate, episodeCode, minutes, playVideo, useData } from './util';

function Backdrop({ item }: { item: Item }) {
  const url = backdropImage(item);
  return url ? <div className="backdrop" style={{ backgroundImage: `url("${url}")` }} /> : null;
}

export function SeriesScreen({ id, seasonId }: { id: string; seasonId?: string }) {
  const { data: series, error } = useData(`item.${id}`, () => getItem(id));
  const { data: seasons } = useData(`seasons.${id}`, () => getSeasons(id));
  const { data: nextUp } = useData(`nextup.${id}`, () => getNextUp(id).catch(() => ({ Items: [], TotalRecordCount: 0 })));
  // Without a chosen season, open the one that holds the next unwatched episode.
  const season = seasonId ?? (nextUp && (seasons?.Items.find((s) => s.Id === nextUp.Items[0]?.SeasonId)?.Id ?? seasons?.Items[0]?.Id));
  if (!series) return <main className="screen">{error && <p className="notice">{error}</p>}</main>;
  return (
    <main className="screen library series">
      <Backdrop item={series} />
      <h1>{series.Name}</h1>
      <nav className="pivots">
        {seasons?.Items.map((s) => (
          <button key={s.Id} data-nav className={s.Id === season ? 'active' : ''} onClick={() => swap('series', id, s.Id)}>
            {s.Name.toLowerCase()}
          </button>
        ))}
      </nav>
      {season && <Episodes key={season} seriesId={id} seasonId={season} preferred={nextUp?.Items[0]?.Id} />}
      {seasons?.Items.length === 0 && <p className="notice">There are no episodes yet.</p>}
    </main>
  );
}

function Episodes({ seriesId, seasonId, preferred }: { seriesId: string; seasonId: string; preferred?: string }) {
  const key = `season.${seasonId}`;
  const { data, error, refresh } = useData(key, () => getEpisodes(seriesId, { seasonId }));
  const items = data?.Items ?? [];
  const [picked, setPicked] = useState(memory.get(key));
  const start = Math.max(
    0,
    items.findIndex((e) => e.Id === preferred),
  );
  const index = Math.min(picked ?? start, Math.max(0, items.length - 1));
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = list.current?.children[index] as HTMLElement | undefined;
    el?.focus({ preventScroll: true });
    el?.scrollIntoView({ block: 'center' });
    // only when the list first appears
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.length > 0]);
  if (!data) return error ? <p className="notice">{error}</p> : <p className="loading">Loading</p>;
  const ep = items[index];
  const image = ep && primaryImage(ep, 480);
  return (
    <div className="split">
      <div className="list" ref={list}>
        {items.map((e, i) => (
          <button
            key={e.Id}
            data-nav
            className={e.UserData?.Played ? 'btn wide row played' : 'btn wide row'}
            onFocus={() => {
              memory.set(key, i);
              setPicked(i);
            }}
            onClick={() => afterSwoosh(() => void playVideo(e))}
            onContextMenu={menuFor(e)}
          >
            <span className="num">{e.IndexNumber ?? ''}</span>
            <span className="name">{e.Name}</span>
            <span className="when">{airDate(e)}</span>
          </button>
        ))}
      </div>
      {ep && (
        <aside>
          <div className="art wide">
            {image ? <img src={image} alt="" /> : <em>{ep.Name}</em>}
            {!!ep.UserData?.PlayedPercentage && <i className="progress" style={{ width: `${ep.UserData.PlayedPercentage}%` }} />}
          </div>
          <strong>{ep.Name}</strong>
          <p className="facts">{[episodeCode(ep), minutes(ep), ep.UserData?.Played && 'watched'].filter(Boolean).join('  |  ')}</p>
          <p className="overview">{ep.Overview}</p>
          <div className="actions inline">
            <button className="btn" data-nav onClick={() => void setPlayed(ep.Id, !ep.UserData?.Played).then(refresh)}>
              {ep.UserData?.Played ? 'Mark as Unwatched' : 'Mark as Watched'}
            </button>
          </div>
        </aside>
      )}
    </div>
  );
}

export function PhotoScreen({ id }: { id: string }) {
  const { data: item } = useData(`item.${id}`, () => getItem(id));
  const image = item && primaryImage(item, 2160);
  return (
    <main className="screen photo" onClick={back}>
      {image && <img src={image} alt={item.Name} />}
    </main>
  );
}
