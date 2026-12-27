import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { MediaStream, primaryImage } from './api';
import { menuFor } from './ContextMenu';
import { Clock } from './Clock';
import { Check, Music } from './Music';
import { back, DIRS, go, toggleFullscreen } from './nav';
import { combo } from './keys';
import { afterSwoosh } from './press';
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
    <button className={`inset ${audio ? 'audio' : ''}`} data-nav onClick={() => go('playing')} onContextMenu={s.item ? menuFor(s.item, { open: () => go('playing') }) : undefined} aria-label={`Now playing: ${s.item?.Name}`}>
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
  const { item } = usePlayer();
  // Kept after playback ends, so the screen does not change while it is being left.
  const last = useRef(item);
  if (item) last.current = item;

  // Leave when playback ends, but not while the first item is still being fetched.
  useEffect(() => {
    if (item) return;
    if (last.current) back();
    else {
      const t = setTimeout(() => !player.state.item && back(), 4000);
      return () => clearTimeout(t);
    }
  }, [item]);

  if (last.current?.MediaType !== 'Audio') return <Watching />;
  return (
    <main className="screen playing audio">
      <div className="stage">
        <VideoHost />
      </div>
      <Music item={last.current} />
    </main>
  );
}

function Watching() {
  const s = usePlayer();
  const [shown, setShown] = useState(true);
  const [menu, setMenu] = useState<'audio' | 'subtitles' | null>(null);
  const timer = useRef(0);
  const words = useRef<HTMLDivElement>(null);
  const visible = shown || !!menu || s.paused || !!s.error;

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

  useEffect(() => {
    if (menu) document.querySelector<HTMLElement>('[data-modal] .active, [data-modal] [data-nav]')?.focus();
    else if (!visible) (document.activeElement as HTMLElement | null)?.blur();
  }, [visible, menu]);

  // There are no on-screen buttons for the keyboard: the keys drive playback directly.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const wanted = ({ 'ctrl+shift+a': 'audio', 'ctrl+u': 'subtitles' } as const)[combo(e)];
      if (wanted) {
        e.preventDefault();
        if (!e.repeat && (wanted === 'audio' ? audios.length > 1 : subs.length > 0)) setMenu(menu === wanted ? null : wanted);
        return wake();
      }
      if (e.ctrlKey && !['Control', 'Shift'].includes(e.key)) wake(); // shows what a shortcut did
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
  const pick = (kind: 'audio' | 'subtitles', index: number) => {
    setMenu(null);
    if (kind === 'audio') player.setAudio(index);
    else player.setSubtitle(index);
  };
  const isOn = (m: MediaStream) => m.Index === (menu === 'audio' ? s.audio : s.subtitle);
  const done = s.duration ? Math.min(1, s.time / s.duration) : 0;

  return (
    <main className={`screen playing ${visible ? 'shown' : ''}`} onMouseMove={wake} onPointerDown={wake}>
      <div className="stage" onClick={() => player.toggle()} onDoubleClick={toggleFullscreen}>
        <VideoHost />
      </div>
      {s.error ? <p className="notice centre">{s.error}</p> : s.loading && <p className="loading centre">Loading</p>}
      <div className="osd">
        <Clock />
        {s.item && (
          <p className="title">
            {s.item.Type === 'Episode' && `${s.item.SeriesName} ${episodeCode(s.item)}: `}
            {s.item.Name}
          </p>
        )}
        <div className="words" ref={words}>
          {audios.length > 1 && (
            <button className="btn" data-nav onClick={() => setMenu('audio')}>
              audio
            </button>
          )}
          {subs.length > 0 && (
            <button className="btn" data-nav onClick={() => setMenu('subtitles')}>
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
              className={isOn(m) ? 'btn active' : 'btn'}
              onClick={() => afterSwoosh(() => pick(menu, m.Index))}
            >
              <span>{m.DisplayTitle ?? m.Language ?? `Track ${m.Index}`}</span>
              {isOn(m) && <Check />}
            </button>
          ))}
        </div>
      )}
    </main>
  );
}
