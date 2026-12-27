import { useEffect, useRef, useState } from 'react';
import { MediaStream } from '../../api/types';
import { Clock } from '../../components/clock/Clock';
import { VideoHost } from '../../components/video-host/VideoHost';
import { Check, SeekPause, SeekPlay } from '../../icons';
import { DIRS } from '../../input/focus';
import { afterSwoosh } from '../../input/press';
import { combo } from '../../input/shortcuts';
import { clock, episodeCode } from '../../lib/format';
import { toggleFullscreen } from '../../lib/fullscreen';
import { player } from '../../player/Player';
import { usePlayer } from '../../player/usePlayer';

type Kind = 'audio' | 'subtitles';

const MENU_KEYS: Record<string, Kind | undefined> = {
    'ctrl+shift+a': 'audio',
    'ctrl+u': 'subtitles',
};

const OFF = { Index: -1, DisplayTitle: 'off' } as MediaStream;

export function Watching() {
    const s = usePlayer();
    const [shown, setShown] = useState(true);
    const [menu, setMenu] = useState<Kind | null>(null);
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
        if (menu) {
            const chosen = '[data-modal] .active, [data-modal] [data-nav]';
            document.querySelector<HTMLElement>(chosen)?.focus();
        } else if (!visible) {
            (document.activeElement as HTMLElement | null)?.blur();
        }
    }, [visible, menu]);

    // There are no on-screen buttons for the keyboard: the keys drive playback directly.
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            const wanted = MENU_KEYS[combo(e)];

            if (wanted) {
                e.preventDefault();
                const available = wanted === 'audio' ? audios.length > 1 : subs.length > 0;

                if (!e.repeat && available) {
                    setMenu(menu === wanted ? null : wanted);
                }

                return wake();
            }

            // Shows what a shortcut did.
            if (e.ctrlKey && !['Control', 'Shift'].includes(e.key)) {
                wake();
            }

            if (e.ctrlKey || e.metaKey || e.altKey) {
                return;
            }

            const dir = DIRS[e.key];

            if (menu) {
                if (e.key === 'Escape' || e.key === 'Backspace') {
                    e.preventDefault();
                    setMenu(null);
                }

                return;
            }

            const onWords = !!words.current?.contains(document.activeElement);

            if (onWords && (dir === 'left' || dir === 'right' || e.key === 'Enter')) {
                return wake();
            }

            if (!dir && e.key !== ' ' && e.key !== 'Enter') {
                return;
            }

            e.preventDefault();

            if (dir === 'left') {
                player.skip(-10);
            } else if (dir === 'right') {
                player.skip(30);
            } else if (dir === 'down') {
                words.current?.querySelector<HTMLElement>('button')?.focus();
            } else if (dir === 'up') {
                (document.activeElement as HTMLElement | null)?.blur();
            } else {
                player.toggle();
            }

            wake();
        };

        // Capture, so these win over the shared handler and over button activation.
        window.addEventListener('keydown', onKey, true);

        return () => window.removeEventListener('keydown', onKey, true);
    });

    const streams = (type: string) => s.source?.MediaStreams?.filter((m) => m.Type === type) ?? [];
    const audios = streams('Audio');
    const subs = streams('Subtitle');

    const pick = (kind: Kind, index: number) => {
        setMenu(null);

        if (kind === 'audio') {
            player.setAudio(index);
        } else {
            player.setSubtitle(index);
        }
    };

    const isOn = (m: MediaStream) => m.Index === (menu === 'audio' ? s.audio : s.subtitle);
    const choices = menu === 'audio' ? audios : [OFF, ...subs];
    const done = s.duration ? Math.min(1, s.time / s.duration) : 0;

    const onSeek = (e: React.MouseEvent) => {
        const r = e.currentTarget.getBoundingClientRect();
        player.seek(((e.clientX - r.left) / r.width) * s.duration);
    };

    return (
        <main
            className={`screen playing ${visible ? 'shown' : ''}`}
            onMouseMove={wake}
            onPointerDown={wake}
        >
            <div className="stage" onClick={() => player.toggle()} onDoubleClick={toggleFullscreen}>
                <VideoHost />
            </div>
            {s.error ? (
                <p className="notice centre">{s.error}</p>
            ) : (
                s.loading && <p className="loading centre">Loading</p>
            )}
            <div className="osd">
                <Clock />
                {s.item && (
                    <p className="title">
                        {s.item.Type === 'Episode' &&
                            `${s.item.SeriesName} ${episodeCode(s.item)}: `}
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
                    onClick={onSeek}
                >
                    <i style={{ width: `${done * 100}%` }} />
                    <span className="bubble" style={{ left: `${done * 100}%` }}>
                        {clock(s.time)}
                        {s.paused ? <SeekPause /> : <SeekPlay />}
                    </span>
                    <span className="total">{clock(s.duration)}</span>
                </div>
            </div>
            {menu && (
                <div className="popup" data-modal>
                    <h2>{menu}</h2>
                    {choices.map((m) => (
                        <button
                            key={m.Index}
                            data-nav
                            className={isOn(m) ? 'btn active' : 'btn'}
                            onClick={() => afterSwoosh(() => pick(menu, m.Index))}
                        >
                            <span>{m.DisplayTitle ?? m.Language ?? `Track ${m.Index}`}</span>
                            {isOn(m) && <Check className="check" aria-hidden />}
                        </button>
                    ))}
                </div>
            )}
        </main>
    );
}
