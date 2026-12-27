import { useLayoutEffect, useRef } from 'react';
import { getItem } from '../../api/library';
import { Item, MediaStream } from '../../api/types';
import { Line, Lines } from '../../components/slide-deck/Lines';
import { Reading } from '../../components/slide-deck/Reading';
import { SlideTitles } from '../../components/slide-deck/SlideTitles';
import { favorite } from '../../components/slide-deck/favorite';
import { Slide } from '../../components/slide-deck/types';
import { useSlides } from '../../components/slide-deck/useSlides';
import { castOf, headingOf } from '../../components/slide-deck/video';
import { watched } from '../../components/slide-deck/watched';
import { useData } from '../../lib/useData';
import { player } from '../../player/Player';
import { usePlayer } from '../../player/usePlayer';
import { streamsOf, Tab } from './tabs';

const OFF = { Index: -1, DisplayTitle: 'off' } as MediaStream;

const nameOf = (stream: MediaStream) =>
    stream.DisplayTitle ?? stream.Language ?? `Track ${stream.Index}`;

/** One line for each track, of which one is in use. */
const tracks = (streams: MediaStream[], used: number | undefined, use: (index: number) => void) =>
    streams.map((stream): Line => ({
        id: `${stream.Index}`,
        text: nameOf(stream),
        end: stream.Index === used ? 'on' : undefined,
        current: stream.Index === used,
        run: () => use(stream.Index),
    }));

/**
 * About what is being watched, across the bottom of the screen, after SlideDeck.NowPlaying.mcml.
 * It is turned like the decks that open in front of the libraries.
 */
export function Details({
    item: playing,
    open,
    tab,
    onTab,
}: {
    item: Item;
    open: boolean;
    tab: Tab;
    onTab: (tab: Tab) => void;
}) {
    const s = usePlayer();
    // Lists come without the description and the cast.
    const { data, refresh } = useData(`item.${playing.Id}`, () => getItem(playing.Id));
    const item = data ?? playing;
    const card = useRef<HTMLDivElement>(null);
    const body = useRef<HTMLDivElement>(null);

    const [name, about, facts] = headingOf(item);
    const cast = castOf(item);
    const audio = streamsOf(s.source, 'Audio');
    const subtitles = streamsOf(s.source, 'Subtitle');

    const information = (
        <div className="details-about">
            <strong>{name}</strong>
            <span>{about}</span>
            <span>{facts}</span>
        </div>
    );

    const slides: (Slide & { title: Tab })[] = [
        { title: 'program information', content: information },
    ];

    if (item.Overview) {
        slides.push({ title: 'synopsis', content: <Reading text={item.Overview} /> });
    }

    if (cast.length) {
        slides.push({ title: 'cast', content: <Lines lines={cast} /> });
    }

    if (audio.length > 1) {
        const lines = tracks(audio, s.audio, (index) => player.setAudio(index));
        slides.push({ title: 'audio', content: <Lines lines={lines} /> });
    }

    if (subtitles.length) {
        const choices = [OFF, ...subtitles];
        const lines = tracks(choices, s.subtitle, (index) => player.setSubtitle(index));
        slides.push({ title: 'subtitles', content: <Lines lines={lines} /> });
    }

    const actions = [watched(item, refresh), favorite(item, refresh)];
    slides.push({ title: 'actions', content: <Lines lines={actions} /> });

    const found = slides.findIndex((slide) => slide.title === tab);
    const at = Math.max(0, found);

    /** The track in use, the first line, or the whole panel when there is nothing to select. */
    const land = () => {
        const to =
            body.current!.querySelector<HTMLElement>('.deck-line.current') ??
            body.current!.querySelector<HTMLElement>('[data-nav]') ??
            card.current!;

        to.focus({ preventScroll: true });
        to.scrollIntoView({ block: 'nearest' });
    };

    const count = slides.length;
    const onTurn = (to: number) => onTab(slides[to].title);
    const { strip, turn, onKeyDown } = useSlides({ card, body, count, at, onTurn, land });

    useLayoutEffect(() => {
        if (open) {
            land();
        } else if (card.current!.contains(document.activeElement)) {
            (document.activeElement as HTMLElement).blur();
        }
    }, [open]);

    return (
        <div
            className={open ? 'details open' : 'details'}
            ref={card}
            tabIndex={-1}
            inert={!open}
            data-modal={open || undefined}
            onKeyDown={onKeyDown}
            role="dialog"
            aria-label={name}
        >
            <i className="details-fog" />
            <SlideTitles strip={strip} slides={slides} at={at} onTurn={turn} />
            <div className="details-panel">
                <div className="details-body" ref={body}>
                    <div key={slides[at].title}>{slides[at].content}</div>
                </div>
            </div>
        </div>
    );
}
