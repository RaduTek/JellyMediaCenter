import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { MediaStream, primaryImage } from './api';
import { Clock } from './Clock';
import { back, DIRS, go, toggleFullscreen } from './nav';
import { player } from './player';
import { clock, episodeCode, usePlayer } from './util';

/** Hosts the shared media element; moving it between hosts would pause it, so resume after. */
export function VideoHost() {
  const host = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const wasPlaying = !player.el.paused;
    host.current!.append(player.el);
    if (wasPlaying) void player.el.play().catch(() => {});
  }, []);
  return <div className="video-host" ref={host} />;
}

export function Inset() {
  const s = usePlayer();
  const audio = s.item?.MediaType === 'Audio';
  const art = audio ? primaryImage(s.item!, 300) : undefined;
  return (
    <button className={`inset ${audio ? 'audio' : ''}`} data-nav onClick={() => go('playing')} aria-label={`Now playing: ${s.item?.Name}`}>
      <VideoHost />
      {audio && (art ? <img src={art} alt="" /> : <span className="disc" />)}
      <span className="caption">
        <b>{s.item?.Name}</b>
        {audio && <span>{s.item?.AlbumArtist}</span>}
        <span>
          {s.error ? 'Cannot play' : clock(s.time)}
          {s.paused && !s.error && ' paused'}
        </span>
      </span>
    </button>
  );
}

export function NowPlaying() {
  const s = usePlayer();
  const audio = s.item?.MediaType === 'Audio';
  const [shown, setShown] = useState(true);
  const [menu, setMenu] = useState<'audio' | 'subtitles' | null>(null);
  const timer = useRef(0);
  const words = useRef<HTMLDivElement>(null);
  const visible = shown || audio || !!menu || s.paused || !!s.error;
  const hadItem = useRef(!!s.item);

  const wake = () => {
    setShown(true);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setShown(false), 4000);
  };
  useEffect(() => {
    wake();
    return () => clearTimeout(timer.current);
  }, []);

  useEffect(() => {
    player.raiseSubtitles(visible);
    return () => player.raiseSubtitles(false);
  }, [visible]);

  // Leave when playback ends, but not while the first item is still being fetched.
  useEffect(() => {
    if (s.item) hadItem.current = true;
    else if (hadItem.current) back();
    else {
      const t = setTimeout(() => !player.state.item && back(), 4000);
      return () => clearTimeout(t);
    }
  }, [s.item]);

  useEffect(() => {
    if (menu) document.querySelector<HTMLElement>('[data-modal] .active, [data-modal] [data-nav]')?.focus();
    else if (!visible) (document.activeElement as HTMLElement | null)?.blur();
  }, [visible, menu]);

  // There are no on-screen buttons for the keyboard: the keys drive playback directly.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const dir = DIRS[e.key];
      if (menu) {
        if (e.key === 'Escape' || e.key === 'Backspace') {
          e.preventDefault();
          setMenu(null);
        }
        return;
      }
      const onWords = !!words.current?.contains(document.activeElement);
      if (onWords && (dir === 'left' || dir === 'right' || e.key === 'Enter')) return wake();
      if (!dir && e.key !== ' ' && e.key !== 'Enter') return;
      e.preventDefault();
      if (dir === 'left') player.skip(-10);
      else if (dir === 'right') player.skip(30);
      else if (dir === 'down') words.current?.querySelector<HTMLElement>('button')?.focus();
      else if (dir === 'up') (document.activeElement as HTMLElement | null)?.blur();
      else player.toggle();
      wake();
    };
    // Capture, so these win over the shared handler and over button activation.
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  });

  const streams = (type: string) => s.source?.MediaStreams?.filter((m) => m.Type === type) ?? [];
  const audios = streams('Audio');
  const subs = streams('Subtitle');
  const art = audio && s.item ? primaryImage(s.item, 720) : undefined;
  const pick = (kind: 'audio' | 'subtitles', index: number) => {
    setMenu(null);
    if (kind === 'audio') player.setAudio(index);
    else player.setSubtitle(index);
  };
  const done = s.duration ? Math.min(1, s.time / s.duration) : 0;

  return (
    <main className={`screen playing ${visible ? 'shown' : ''} ${audio ? 'audio' : ''}`} onMouseMove={wake} onPointerDown={wake}>
      <div className="stage" onClick={() => !audio && player.toggle()} onDoubleClick={toggleFullscreen}>
        <VideoHost />
      </div>
      {audio && s.item && (
        <div className="music">
          <div className="art square">{art ? <img src={art} alt="" /> : <span className="disc" />}</div>
          <div>
            <h1>{s.item.Name}</h1>
            <p>{s.item.AlbumArtist}</p>
            <p>{s.item.Album}</p>
            {s.queue.length > 1 && (
              <p className="dim">
                {s.index + 1} of {s.queue.length}
                {s.queue[s.index + 1] && `  |  next: ${s.queue[s.index + 1].Name}`}
              </p>
            )}
          </div>
        </div>
      )}
      {s.error ? <p className="notice centre">{s.error}</p> : s.loading && <p className="loading centre">Loading</p>}
      <div className="osd">
        {!audio && <Clock />}
        {!audio && s.item && (
          <p className="title">
            {s.item.Type === 'Episode' && `${s.item.SeriesName} ${episodeCode(s.item)}: `}
            {s.item.Name}
          </p>
        )}
        <div className="words" ref={words}>
          {audios.length > 1 && (
            <button data-nav onClick={() => setMenu('audio')}>
              audio
            </button>
          )}
          {subs.length > 0 && (
            <button data-nav onClick={() => setMenu('subtitles')}>
              subtitles
            </button>
          )}
        </div>
        <div
          className="seek"
          role="progressbar"
          aria-valuenow={Math.round(s.time)}
          aria-valuemax={Math.round(s.duration)}
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            player.seek(((e.clientX - r.left) / r.width) * s.duration);
          }}
        >
          <i style={{ width: `${done * 100}%` }} />
          <span className="bubble" style={{ left: `${done * 100}%` }}>
            {clock(s.time)}
            <svg viewBox="0 0 10 12">{s.paused ? <path d="M2 1h2.200v10H2zM6 1h2.200v10H6z" /> : <path d="M1.500 1l8 5-8 5z" />}</svg>
          </span>
          <span className="total">{clock(s.duration)}</span>
        </div>
      </div>
      {menu && (
        <div className="popup" data-modal>
          <h2>{menu}</h2>
          {[...(menu === 'subtitles' ? [{ Index: -1, DisplayTitle: 'off' } as MediaStream] : []), ...(menu === 'audio' ? audios : subs)].map((m) => (
            <button
              key={m.Index}
              data-nav
              className={m.Index === (menu === 'audio' ? s.audio : s.subtitle) ? 'active' : ''}
              onClick={() => pick(menu, m.Index)}
            >
              {m.DisplayTitle ?? m.Language ?? `Track ${m.Index}`}
            </button>
          ))}
        </div>
      )}
    </main>
  );
}
