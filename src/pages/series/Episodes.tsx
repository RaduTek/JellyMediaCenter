import { useEffect, useRef, useState } from 'react';
import { primaryImage } from '../../api/images';
import { getEpisodes, setPlayed } from '../../api/library';
import { menuFor } from '../../components/context-menu/menuFor';
import { afterSwoosh } from '../../input/press';
import { airDate, episodeCode, minutes } from '../../lib/format';
import { memory } from '../../lib/memory';
import { useData } from '../../lib/useData';
import { playVideo } from '../../player/actions';

export function Episodes({
    seriesId,
    seasonId,
    preferred,
}: {
    seriesId: string;
    seasonId: string;
    preferred?: string;
}) {
    const key = `season.${seasonId}`;
    const { data, error, refresh } = useData(key, () => getEpisodes(seriesId, { seasonId }));
    const items = data?.Items ?? [];
    const [picked, setPicked] = useState(memory.get(key));

    const next = items.findIndex((e) => e.Id === preferred);
    const start = Math.max(0, next);

    const index = Math.min(picked ?? start, Math.max(0, items.length - 1));
    const list = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const el = list.current?.children[index] as HTMLElement | undefined;
        el?.focus({ preventScroll: true });
        el?.scrollIntoView({ block: 'center' });
        // only when the list first appears
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [items.length > 0]);

    if (!data) {
        return error ? <p className="notice">{error}</p> : <p className="loading">Loading</p>;
    }

    const ep = items[index];
    const image = ep && primaryImage(ep, 480);
    const watched = ep?.UserData?.Played;
    const progress = ep?.UserData?.PlayedPercentage;
    const line = ep && [episodeCode(ep), minutes(ep), watched && 'watched'];

    const toggleWatched = async () => {
        await setPlayed(ep.Id, !watched);
        refresh();
    };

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
                        {!!progress && <i className="progress" style={{ width: `${progress}%` }} />}
                    </div>
                    <strong>{ep.Name}</strong>
                    <p className="facts">{line.filter(Boolean).join('  |  ')}</p>
                    <p className="overview">{ep.Overview}</p>
                    <div className="actions inline">
                        <button className="btn" data-nav onClick={() => void toggleWatched()}>
                            {watched ? 'Mark as Unwatched' : 'Mark as Watched'}
                        </button>
                    </div>
                </aside>
            )}
        </div>
    );
}
