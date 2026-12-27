import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { getItem, Item, primaryImage, setFavorite, setPlayed, TICKS } from './api';
import { unit } from './input';
import { back, DIRS, memory } from './nav';
import { player } from './player';
import { sound } from './sound';
import { airDate, albumTracks, clock, episodeCode, facts, minutes, playVideo, resumeSeconds, useData, usePlayer } from './util';

/**
 * Details of an album or a video on a card in front of the page they were opened from.
 * After SlideDeck.Details.mcml and its slides: the heading, commands and picture belong to the whole deck,
 * only the lower part changes from slide to slide. Measures are the original's, in "u".
 */

interface Slide {
  title: string;
  content: React.ReactNode;
}
interface Command {
  id: string;
  label: string;
  icon: 'play' | 'add' | 'restart';
  detail?: string;
  run: () => void;
}
interface Deck {
  id: string;
  heading?: [string, string, string];
  picture?: { src?: string; shape: 'square' | 'tall' | 'wide' };
  commands: Command[];
  slides: Slide[];
  error?: string;
}
interface Showing {
  open: boolean;
  onClosed: () => void;
}

const GLYPHS: Record<Command['icon'], string> = {
  play: 'M14 8.500v13l11-6.500z',
  add: 'M17 8h4v5h5v4h-5v5h-4v-5h-5v-4h5z',
  restart: 'M12 8.500h2.800v13h-2.800zM26 8.500v13l-10-6.500z',
};
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** The original's slide animation: most of the way in 0.3 s, the last bit until 0.7 s. */
const slideIn = (way: number, fade: boolean) =>
  [
    { translate: `${way * 202 * unit()}px`, ...(fade && { opacity: 0 }), easing: 'cubic-bezier(.37, 0, .63, 1)' },
    { translate: `${way * 10 * unit()}px`, ...(fade && { opacity: 1 }), easing: 'cubic-bezier(.1, .7, .3, 1)', offset: 0.43 },
    { translate: '0px', ...(fade && { opacity: 1 }) },
  ] as Keyframe[];

function SlideDeck({ id, heading, picture, commands, slides, error, open, onClosed }: Deck & Showing) {
  const card = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const slot = `deck.${id}`;
  const [chosen, setChosen] = useState(memory.get(slot) ?? 0);
  const at = Math.min(chosen, slides.length - 1);
  const shown = useRef(at);
  const closed = useRef(onClosed);
  closed.current = onClosed;

  // The card fades in tilted slightly towards the floor and turns to face the viewer. It leaves by coming closer and fading.
  const pose = useRef({ transform: 'none', opacity: '1' });
  useLayoutEffect(() => {
    const el = card.current!;
    const turned = (degrees: number) => ({ transform: `perspective(${1.95 * el.offsetHeight}px) rotateX(${degrees}deg)` });
    const a = open
      ? el.animate([{ ...turned(-30), opacity: 0 }, { opacity: 1, offset: 0.4 }, turned(0)], {
          duration: still() ? 0 : 450,
          easing: 'cubic-bezier(.25, .4, .3, 1)',
          fill: 'backwards',
        })
      : el.animate([pose.current, { opacity: 0, transform: 'scale(1.16)' }], {
          duration: still() ? 0 : 240,
          easing: 'cubic-bezier(.15, .7, .2, 1)',
          fill: 'both',
        });
    if (!open) a.onfinish = () => closed.current();
    return () => {
      // Closed while still turning: leave from there.
      const { transform, opacity } = getComputedStyle(el);
      pose.current = { transform, opacity };
      a.cancel();
    };
  }, [open]);

  // Commands may still change when fresh data arrives (a resume point, say); stay with the first one then.
  const first = commands[0]?.id;
  useLayoutEffect(() => {
    if (!open || !first || body.current!.contains(document.activeElement)) return;
    card.current!.querySelector<HTMLElement>('.deck-commands button')?.focus({ preventScroll: true });
  }, [open, first]);

  // The chosen title always starts at the same place.
  const place = () => {
    // The size watcher may still call once after the deck is gone.
    const title = strip.current?.children[shown.current] as HTMLElement | undefined;
    if (title) strip.current!.style.transform = `translateX(calc(${-title.offsetLeft / unit()} * var(--u)))`;
  };
  useLayoutEffect(() => {
    const way = Math.sign(at - shown.current);
    shown.current = at;
    place();
    if (!way) return;
    // Lines of the previous slide are gone; continue at the top of the new one, or on the commands.
    if (document.activeElement === document.body || !card.current!.contains(document.activeElement)) {
      const to = body.current!.querySelector<HTMLElement>('[data-nav]') ?? card.current!.querySelector<HTMLElement>('.deck-commands button');
      to?.focus({ preventScroll: true });
    }
    if (still()) return;
    strip.current!.animate(slideIn(way, false), 700);
    body.current!.animate(slideIn(way, true), 700);
  }, [at, slides.length]);
  useEffect(() => {
    const watch = new ResizeObserver(place);
    watch.observe(strip.current!);
    return () => watch.disconnect();
  }, []);

  const turn = (to: number) => {
    if (to === at || to < 0 || to >= slides.length) return;
    void sound('move');
    memory.set(slot, to);
    setChosen(to);
  };
  const live = useRef(turn);
  live.current = turn;
  const now = useRef(at);
  now.current = at;

  // Sideways swipes turn to the next slide; up and down scrolls the slide natively.
  useEffect(() => {
    const el = card.current!;
    let start: { x: number; y: number } | null = null;
    let sum = 0;
    let quiet = 0;
    const down = (e: PointerEvent) => {
      start = e.pointerType === 'mouse' ? null : { x: e.clientX, y: e.clientY };
    };
    const move = (e: PointerEvent) => {
      if (!start) return;
      const dx = start.x - e.clientX;
      if (Math.abs(dx) < 50 * unit() || Math.abs(dx) < Math.abs(start.y - e.clientY) * 1.5) return;
      start = null;
      // The finger may still be on a line; that is not a tap on it.
      const swallow = (c: Event) => (c.preventDefault(), c.stopPropagation());
      el.addEventListener('click', swallow, { capture: true, once: true });
      el.addEventListener('pointerup', () => setTimeout(() => el.removeEventListener('click', swallow, true), 60), { once: true });
      live.current(now.current + Math.sign(dx));
    };
    const wheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      const fresh = e.timeStamp - quiet > 200;
      quiet = e.timeStamp;
      if (fresh) sum = 0;
      // One turn per swipe, however long its momentum lasts.
      if (Math.abs(sum) >= 60) return;
      sum += e.deltaX;
      if (Math.abs(sum) >= 60) live.current(now.current + Math.sign(sum));
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('wheel', wheel, { passive: false });
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('wheel', wheel);
    };
  }, []);

  const onKeyDown = (e: React.KeyboardEvent) => {
    const dir = DIRS[e.key];
    if (dir !== 'left' && dir !== 'right') return;
    e.preventDefault();
    if (!e.repeat) turn(at + (dir === 'left' ? -1 : 1));
  };

  return (
    <div className="deck" inert={!open} onKeyDown={onKeyDown} role="dialog" aria-label={heading?.[0]}>
      <div className="deck-away" onClick={back} />
      <div className="deck-card" ref={card}>
        <div className="deck-sheet" />
        <div className="deck-titles">
          <div ref={strip}>
            {slides.map((s, i) => (
              <button key={s.title} tabIndex={-1} className={i === at ? 'active' : ''} onClick={() => turn(i)}>
                {s.title}
              </button>
            ))}
          </div>
        </div>
        <div className="deck-turn">
          {[-1, 1].map((d) => (
            <button key={d} tabIndex={-1} disabled={!slides[at + d]} aria-label={d < 0 ? 'Previous' : 'Next'} onClick={() => turn(at + d)}>
              <svg viewBox="0 0 22 27" aria-hidden>
                <path d={d < 0 ? 'M21 0h-8L0 13.500 13 27h8L9 13.500z' : 'M1 0h8l13 13.500L9 27H1l12-13.500z'} />
              </svg>
            </button>
          ))}
        </div>
        <div className="deck-heading">
          <strong>{heading?.[0]}</strong>
          {heading?.[1] && <span>{heading[1]}</span>}
          {heading?.[2] && <small>{heading[2]}</small>}
        </div>
        <div className="deck-commands">
          {commands.map((c) => (
            <button key={c.id} data-nav onClick={c.run}>
              <svg viewBox="0 0 38 30" aria-hidden>
                <path d={GLYPHS[c.icon]} />
              </svg>
              {c.label}
              {c.detail && <small>{c.detail}</small>}
            </button>
          ))}
        </div>
        {picture && <div className={`deck-picture ${picture.shape}`}>{picture.src ? <img src={picture.src} alt="" /> : <em>{heading?.[0]}</em>}</div>}
        <div className="deck-window">
          <div className="deck-body" ref={body}>
            {error ? <p>{error}</p> : <div key={at}>{slides[at]?.content}</div>}
          </div>
        </div>
      </div>
    </div>
  );
}

interface Line {
  id: string;
  text: string;
  end?: string;
  section?: string;
  current?: boolean;
  run?: () => void;
}
/** Selectable lines, optionally under small headings. */
function Lines({ lines }: { lines: Line[] }) {
  return (
    <div className="deck-scroll">
      {lines.map((l) => (
        <div key={l.id}>
          {l.section && <h3>{l.section}</h3>}
          <button data-nav className={l.current ? 'deck-line current' : 'deck-line'} onClick={l.run}>
            <span>{l.text}</span>
            {l.end && <span>{l.end}</span>}
          </button>
        </div>
      ))}
    </div>
  );
}

/** Running text. Takes the focus only when there is more of it than fits, and then scrolls with up and down. */
function Reading({ text }: { text: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [long, setLong] = useState(false);
  useLayoutEffect(() => {
    const el = box.current!;
    const measure = () => setLong(el.scrollHeight > el.clientHeight + 2);
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    measure();
    return () => watch.disconnect();
  }, [text]);
  const onKeyDown = (e: React.KeyboardEvent) => {
    const dir = DIRS[e.key];
    const el = box.current!;
    const room = dir === 'up' ? el.scrollTop : dir === 'down' ? el.scrollHeight - el.clientHeight - el.scrollTop : 0;
    if (dir === 'down') e.preventDefault();
    if (room < 2) return;
    e.preventDefault();
    el.scrollBy({ top: (dir === 'up' ? -1 : 1) * 105 * unit(), behavior: 'smooth' });
  };
  return (
    <div className="deck-scroll deck-text" ref={box} data-nav={long || undefined} tabIndex={long ? 0 : undefined} onKeyDown={onKeyDown}>
      {text}
    </div>
  );
}

const favorite = (item: Item, refresh: () => void): Line => ({
  id: 'favorite',
  text: item.UserData?.IsFavorite ? 'remove from favorites' : 'add to favorites',
  run: () => void setFavorite(item.Id, !item.UserData?.IsFavorite).then(refresh),
});

function shuffled<T>(list: T[]) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function AlbumDeck({ id, ...showing }: { id: string } & Showing) {
  const { data: album, error, refresh } = useData(`item.${id}`, () => getItem(id));
  const { data } = useData(`tracks.${id}`, () => albumTracks(id));
  const { item: playing } = usePlayer();
  const tracks = data?.Items ?? [];
  const lines = tracks.map((t, i) => ({
    id: t.Id,
    text: t.Name,
    end: clock((t.RunTimeTicks ?? 0) / TICKS),
    current: t.Id === playing?.Id,
    run: () => void player.play(tracks, i),
  }));
  const actions: Line[] = [
    { id: 'shuffle', text: 'shuffle album', run: () => void player.play(shuffled(tracks)) },
    { id: 'next', text: 'play next', run: () => void player.enqueue(tracks, true) },
    ...(album ? [favorite(album, refresh)] : []),
  ];
  return (
    <SlideDeck
      id={id}
      heading={album && [album.Name, ...facts(album)]}
      picture={album && { src: primaryImage(album), shape: 'square' }}
      commands={[
        { id: 'add', label: 'add to now playing', icon: 'add', run: () => void player.enqueue(tracks) },
        { id: 'play', label: 'play album', icon: 'play', run: () => void player.play(tracks) },
      ]}
      slides={[
        { title: 'album', content: <Lines lines={lines} /> },
        { title: 'actions', content: <Lines lines={actions} /> },
      ]}
      error={album ? undefined : error}
      {...showing}
    />
  );
}

function VideoDeck({ id, ...showing }: { id: string } & Showing) {
  const { data: item, error, refresh } = useData(`item.${id}`, () => getItem(id));
  if (!item) return <SlideDeck id={id} commands={[]} slides={[{ title: 'synopsis', content: null }]} error={error} {...showing} />;
  const resume = resumeSeconds(item);
  const played = item.UserData?.Played;
  const episode = item.Type === 'Episode';
  const people = (type: string, section: string): Line[] =>
    (item.People ?? [])
      .filter((p) => p.Type === type)
      .map((p, i) => ({ id: `${type}.${i}`, text: p.Name, end: p.Role, section: i ? undefined : section }));
  const cast = [...people('Actor', 'cast'), ...people('Director', 'director'), ...people('Writer', 'writer')];
  const line = [
    episode ? airDate(item) : item.ProductionYear,
    item.OfficialRating,
    minutes(item),
    item.CommunityRating && `★ ${item.CommunityRating.toFixed(1)}`,
  ];
  return (
    <SlideDeck
      id={id}
      heading={[
        item.Name,
        episode ? [item.SeriesName, episodeCode(item)].filter(Boolean).join('   ') : (item.Genres?.slice(0, 3).join(', ') ?? ''),
        line.filter(Boolean).join('   '),
      ]}
      picture={{ src: primaryImage(item), shape: item.Type === 'Movie' ? 'tall' : 'wide' }}
      commands={[
        ...(resume > 0 ? [{ id: 'resume', label: 'resume', detail: clock(resume), icon: 'play' as const, run: () => void playVideo(item) }] : []),
        {
          id: 'play',
          label: resume > 0 ? 'play from beginning' : 'play',
          icon: resume > 0 ? 'restart' : 'play',
          run: () => void playVideo(item, true),
        },
      ]}
      slides={[
        { title: 'synopsis', content: <Reading text={item.Overview ?? 'No description is available.'} /> },
        ...(cast.length ? [{ title: 'cast', content: <Lines lines={cast} /> }] : []),
        {
          title: 'actions',
          content: (
            <Lines
              lines={[
                { id: 'played', text: played ? 'mark as unwatched' : 'mark as watched', run: () => void setPlayed(id, !played).then(refresh) },
                favorite(item, refresh),
              ]}
            />
          ),
        },
      ]}
      {...showing}
    />
  );
}

/** Shows the deck for a route, and lets it leave before it is taken away. */
export function Decks({ route, instantly }: { route: string[] | null; instantly: boolean }) {
  const [shown, setShown] = useState(route);
  if (route ? route !== shown : instantly && shown) setShown(route);
  if (!shown) return null;
  const [kind, id] = shown;
  const Kind = kind === 'album' ? AlbumDeck : VideoDeck;
  return <Kind key={id} id={id} open={!!route} onClosed={() => setShown(null)} />;
}
