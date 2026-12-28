import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Item } from '../../api/types';
import { FadingLines } from '../../components/fading-lines/FadingLines';
import { Check } from '../../icons';
import { DIRS } from '../../input/focus';
import { useFlag } from '../../lib/flag';
import { clock } from '../../lib/format';
import { musicSeekBar } from '../../lib/musicSeekBar';
import { go } from '../../lib/router';
import { player } from '../../player/Player';
import { usePlayer } from '../../player/usePlayer';
import { Cover } from './Cover';
import { Facts } from './Facts';
import { SeekBar } from './SeekBar';
import { Place } from './place';

const REST = 15_000;
const SWITCH = 45_000;

/**
 * Now Playing for music, after AudioNowPlaying.xml. Left alone for a while the commands slide away,
 * the cover grows and then changes sides every now and then. Measures and times are the original's.
 */
export function Music({ item }: { item: Item }) {
    const s = usePlayer();
    const seekBar = useFlag(musicSeekBar);
    const [place, setPlace] = useState<Place>('menu');
    const menu = useRef<HTMLDivElement>(null);
    const chosen = useRef<HTMLElement | null>(null);
    const live = useRef(place);
    live.current = place;
    const rested = useRef(false);
    /** A finger came down on the cover while the commands were away. They wait until it is done. */
    const held = useRef(false);
    const swiping = useRef(false);
    const wakeNow = useRef(() => {});

    if (place !== 'menu') {
        rested.current = true;
    }

    useEffect(() => {
        let timer = 0;

        const wake = () => {
            held.current = false;
            setPlace('menu');
            clearTimeout(timer);
            timer = window.setTimeout(() => setPlace('right'), REST);
        };

        const onKey = (e: KeyboardEvent) => {
            if (e.ctrlKey || e.metaKey || e.altKey) {
                return;
            }

            const resting = live.current !== 'menu';
            const dir = DIRS[e.key];
            wake();

            // The first key only brings the commands back.
            if (resting && (dir || e.key === 'Enter')) {
                return e.preventDefault();
            }

            if (dir === 'left') {
                player.skip(-10);
            } else if (dir === 'right') {
                player.skip(30);
            } else if (e.key === ' ') {
                player.toggle();
            } else {
                return;
            }

            e.preventDefault();
        };

        // Some browsers press the selected button when Space is let go.
        const onKeyUp = (e: KeyboardEvent) => {
            if (e.key === ' ') {
                e.preventDefault();
            }
        };

        // Browsers also report moves when things slide under a still pointer.
        const onMove = (e: PointerEvent) => {
            if (!held.current && (e.movementX || e.movementY)) {
                wake();
            }
        };

        const onDown = (e: PointerEvent) => {
            const onCover = !!(e.target as Element).closest('[data-swipe]');

            if (live.current !== 'menu' && onCover && e.pointerType !== 'mouse') {
                held.current = true;
            } else {
                wake();
            }
        };

        // After a swipe the covers still have to come to rest, see onSwipe.
        const onUp = () => {
            if (held.current && !swiping.current) {
                wake();
            }
        };

        wakeNow.current = wake;
        wake();
        window.addEventListener('keydown', onKey, true);
        window.addEventListener('keyup', onKeyUp, true);
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerdown', onDown);
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onUp);

        return () => {
            clearTimeout(timer);
            window.removeEventListener('keydown', onKey, true);
            window.removeEventListener('keyup', onKeyUp, true);
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerdown', onDown);
            window.removeEventListener('pointerup', onUp);
            window.removeEventListener('pointercancel', onUp);
        };
    }, []);

    const scrubbing = s.scrub !== null;
    useEffect(() => wakeNow.current(), [scrubbing]);

    useEffect(() => {
        if (place === 'menu') {
            return;
        }

        const t = setTimeout(() => setPlace(place === 'right' ? 'left' : 'right'), SWITCH);

        return () => clearTimeout(t);
    }, [place]);

    // The commands are inert while away, which takes the focus from them.
    useLayoutEffect(() => {
        if (place === 'menu') {
            const command = chosen.current ?? menu.current?.querySelector('button');
            command?.focus({ preventScroll: true });
        }
    }, [place]);

    const onSwipe = (active: boolean) => {
        swiping.current = active;

        if (!active) {
            wakeNow.current();
        }
    };

    const command = (label: string, run: () => void, on?: boolean) => (
        <button
            className="btn"
            data-nav
            aria-pressed={on}
            onClick={run}
            onFocus={(e) => {
                chosen.current = e.currentTarget;
            }}
        >
            {label}
            {on && <Check className="check" aria-hidden />}
        </button>
    );

    return (
        <div className={`np ${place} ${rested.current ? '' : 'entering'}`}>
            <div className="np-menu-glow" />
            <div className="np-stage">
                <div className="np-glow">
                    <i />
                </div>
                {/* A new element for every place: the text is not seen moving,
    it fades in where it belongs. */}
                <div className="np-text" key={place}>
                    <h1>
                        <FadingLines lines={2}>{item.Name}</FadingLines>
                    </h1>
                    {item.AlbumArtist && (
                        <p>
                            <FadingLines lines={2}>{item.AlbumArtist}</FadingLines>
                        </p>
                    )}
                    {item.Album && (
                        <p>
                            <FadingLines lines={2}>{item.Album}</FadingLines>
                        </p>
                    )}
                    <time>{clock(s.scrub ?? s.time)}</time>
                    {s.error ? (
                        <p className="np-error">
                            <FadingLines lines={4}>{s.error}</FadingLines>
                        </p>
                    ) : (
                        <Facts item={item} />
                    )}
                </div>
                <Cover item={item} resting={place === 'menu' ? null : place} onSwipe={onSwipe} />
                <div className="np-menu" ref={menu} inert={place !== 'menu'}>
                    {command('View Song List', () => go('queue'))}
                    {command('Visualise', () => go('playing', 'visualize'))}
                    {command('Shuffle', () => player.toggleShuffle(), s.shuffle)}
                    {command('Repeat', () => player.toggleRepeat(), s.repeat)}
                </div>
            </div>
            {seekBar && (
                <div className="np-seek">
                    <SeekBar onHold={() => wakeNow.current()} />
                </div>
            )}
        </div>
    );
}
