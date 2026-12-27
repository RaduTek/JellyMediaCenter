import { useEffect, useRef, useState } from 'react';
import { Clock } from '../../components/clock/Clock';
import { VideoHost } from '../../components/video-host/VideoHost';
import { DIRS } from '../../input/focus';
import { trembles } from '../../input/mode';
import { combo } from '../../input/shortcuts';
import { toggleFullscreen } from '../../lib/fullscreen';
import { tick } from '../../lib/haptics';
import { answerInfo } from '../../lib/info';
import { interceptBack } from '../../lib/router';
import { player } from '../../player/Player';
import { usePlayer } from '../../player/usePlayer';
import { Details } from './Details';
import { SeekBar } from './SeekBar';
import { streamsOf, Tab } from './tabs';
import { useTapToHide } from './useTapToHide';

const TAB_KEYS: Record<string, 'audio' | 'subtitles' | undefined> = {
    'ctrl+shift+a': 'audio',
    'ctrl+u': 'subtitles',
};

/** How many lines subtitles move up to stay clear of the seek bar, and of the details. */
const ABOVE_BAR = 6;
const ABOVE_DETAILS = 9;

/** Milliseconds in which a second click makes it full screen instead of hiding the controls. */
const DOUBLE_CLICK = 250;

export function Watching() {
    const s = usePlayer();
    const [shown, setShown] = useState(true);
    const [held, setHeld] = useState(false);
    const [open, setOpen] = useState(false);
    /** Stays the same while the details fade. */
    const [tab, setTab] = useState<Tab>('program information');
    /** Put away by a tap, which also holds while paused. */
    const [away, setAway] = useState(false);
    const timer = useRef(0);
    const inUse = shown || held || open || s.scrub !== null;
    const visible = inUse || (s.paused && !away) || !!s.error;

    const wake = () => {
        setShown(true);
        setAway(false);
        clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setShown(false), 4000);
    };

    const putAway = () => {
        clearTimeout(timer.current);
        setShown(false);
        setAway(true);
    };

    const tap = useTapToHide({ blocked: open, wait: DOUBLE_CLICK, onHide: putAway });

    const show = (next: Tab) => {
        setTab(next);
        setOpen(true);
    };

    const close = () => {
        setOpen(false);
        wake();
    };

    const onHold = (now: boolean) => {
        setHeld(now);
        wake();
    };

    useEffect(() => {
        wake();

        return () => clearTimeout(timer.current);
    }, []);

    // Stays for a while after a controller has moved the position.
    const scrubbing = s.scrub !== null;
    useEffect(wake, [scrubbing]);

    useEffect(() => {
        if (open) {
            player.raiseSubtitles(ABOVE_DETAILS);
        } else {
            player.raiseSubtitles(visible ? ABOVE_BAR : 0);
        }

        return () => player.raiseSubtitles(0);
    }, [visible, open]);

    useEffect(() => {
        if (!open) {
            return;
        }

        interceptBack(close);

        return () => interceptBack(null);
    }, [open]);

    // Pausing or going on shows the controls again, wherever it was asked for.
    useEffect(() => setAway(false), [s.paused]);

    // The info button opens the details, and closes them again.
    useEffect(() => {
        answerInfo(open ? close : () => show('program information'));

        return () => answerInfo(null);
    }, [open]);

    // There are no on-screen buttons for the keyboard: the keys drive playback directly.
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            const wanted = TAB_KEYS[combo(e)];

            if (wanted) {
                e.preventDefault();

                const available =
                    wanted === 'audio'
                        ? streamsOf(s.source, 'Audio').length > 1
                        : streamsOf(s.source, 'Subtitle').length > 0;

                if (e.repeat || !available) {
                    return wake();
                }

                if (open && tab === wanted) {
                    close();
                } else {
                    show(wanted);
                }

                return;
            }

            // Shows what a shortcut did.
            if (e.ctrlKey && !['Control', 'Shift'].includes(e.key)) {
                wake();
            }

            // The details take care of their own keys.
            if (open || e.ctrlKey || e.metaKey || e.altKey) {
                return;
            }

            const dir = DIRS[e.key];

            if (!dir && e.key !== ' ' && e.key !== 'Enter') {
                return;
            }

            e.preventDefault();

            if (dir === 'left') {
                player.skip(-10);
            } else if (dir === 'right') {
                player.skip(30);
            } else if (dir) {
                show('program information');
            } else {
                player.toggle();
            }

            wake();
        };

        // The right mouse button, a long press and the menu key ask for the details.
        const onMenu = () => {
            if (!open) {
                show('program information');
            }
        };

        // Capture, so these win over the shared handler and over button activation.
        window.addEventListener('keydown', onKey, true);
        window.addEventListener('contextmenu', onMenu);

        return () => {
            window.removeEventListener('keydown', onKey, true);
            window.removeEventListener('contextmenu', onMenu);
        };
    });

    // Not with the right button, which asks for the details.
    const onStage = (e: React.PointerEvent) => {
        if (open && e.button === 0) {
            tick();
            close();
        }
    };

    const onDoubleClick = () => {
        tick();
        toggleFullscreen();
    };

    const onPointerDown = (e: React.PointerEvent) => {
        tap.onPointerDown(e);
        wake();
    };

    const onMouseMove = (e: React.MouseEvent) => {
        if (!trembles(e)) {
            wake();
        }
    };

    const classes = ['screen playing', visible && 'shown', open && 'detailed'];

    return (
        <main
            className={classes.filter(Boolean).join(' ')}
            onMouseMove={onMouseMove}
            onPointerDown={onPointerDown}
            onClick={tap.onClick}
        >
            <div className="stage" onPointerDown={onStage} onDoubleClick={onDoubleClick}>
                <VideoHost />
            </div>
            {s.error ? (
                <p className="notice centre">{s.error}</p>
            ) : (
                s.loading && <p className="loading centre">Loading</p>
            )}
            <div className="osd">
                <Clock />
                <div className="osd-bar">
                    <SeekBar onHold={onHold} />
                </div>
            </div>
            {s.item && (
                <Details key={s.item.Id} item={s.item} open={open} tab={tab} onTab={setTab} />
            )}
        </main>
    );
}
