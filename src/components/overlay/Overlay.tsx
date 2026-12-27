import { useEffect, useRef } from 'react';
import { BackBall, Orb, PauseBall, PlayBall, TRANSPORT } from '../../icons';
import { watchControls } from '../../lib/controls';
import { useFlag } from '../../lib/flag';
import {
    canFullscreen,
    hideFullscreenButton,
    toggleFullscreen,
    useFullscreen,
} from '../../lib/fullscreen';
import { useInfo } from '../../lib/info';
import { back, home } from '../../lib/router';
import { useSelection } from '../../lib/selection';
import { player } from '../../player/Player';
import { isPlayable, playOrPause } from '../../player/actions';
import { usePlayer } from '../../player/usePlayer';
import { builtInVolume } from '../../player/volume';
import { VolumeKey } from './VolumeKey';

/** Clicking a control must not take the selection away from the screen underneath. */
const keepFocus = (e: React.MouseEvent) => e.preventDefault();

/**
 * The mouse and touch controls, identical on every screen: back and Start in the top left, full
 * screen in the top right, where the original has its window controls, and transport in the bottom
 * right. CSS hides them while a keyboard or remote is in use.
 */
export function Overlay() {
    const s = usePlayer();
    const selection = useSelection();
    const info = useInfo();
    const fullscreen = useFullscreen();
    const volume = useFlag(builtInVolume);
    const hideButton = useFlag(hideFullscreenButton);
    const hasWindowKey = canFullscreen && !(fullscreen && hideButton);
    const active = !!s.item;
    const playing = active && !s.paused;
    const bar = useRef<HTMLDivElement>(null);

    useEffect(() => watchControls(bar.current!), []);

    const key = (label: string, name: keyof typeof TRANSPORT, run?: () => void, on = active) => {
        const Icon = TRANSPORT[name];

        return (
            <button
                className="tkey"
                aria-label={label}
                title={label}
                tabIndex={-1}
                disabled={!on || !run}
                onClick={run}
            >
                <Icon />
            </button>
        );
    };

    return (
        <>
            <div className="overlay top" onMouseDown={keepFocus}>
                <button
                    className="ball small"
                    aria-label="Back"
                    title="Back"
                    tabIndex={-1}
                    onClick={back}
                >
                    <BackBall />
                </button>
                <button
                    className="ball"
                    aria-label="Start"
                    title="Start"
                    tabIndex={-1}
                    onClick={home}
                >
                    <Orb />
                </button>
            </div>
            {hasWindowKey && (
                <div className="overlay window" onMouseDown={keepFocus}>
                    {key(
                        fullscreen ? 'Leave full screen' : 'Full screen',
                        fullscreen ? 'restore' : 'maximize',
                        toggleFullscreen,
                        true,
                    )}
                </div>
            )}
            <div className="overlay bottom" ref={bar} onMouseDown={keepFocus}>
                {/* Stands where the original has recording and channels, which need live TV. */}
                <div>{key('Details', 'info', info ?? undefined)}</div>
                <i />
                <div>{key('Stop', 'stop', () => void player.stop())}</div>
                <i />
                <div>
                    {key('Rewind', 'rewind', () => player.skip(-10))}
                    {key('Previous', 'previous', () => void player.prev())}
                    <button
                        className="ball"
                        aria-label={playing ? 'Pause' : 'Play'}
                        tabIndex={-1}
                        disabled={!active && !isPlayable(selection)}
                        onClick={() => void playOrPause()}
                    >
                        {playing ? <PauseBall /> : <PlayBall />}
                    </button>
                    {key('Next', 'next', () => void player.next(), active && player.hasNext())}
                    {key('Fast forward', 'forward', () => player.skip(30))}
                </div>
                {volume && (
                    <>
                        <i />
                        <div>
                            {key(
                                s.muted ? 'Unmute' : 'Mute',
                                s.muted ? 'muted' : 'sound',
                                () => player.toggleMute(),
                                true,
                            )}
                            <VolumeKey label="Volume down" by={-1} />
                            <VolumeKey label="Volume up" by={1} />
                        </div>
                    </>
                )}
            </div>
        </>
    );
}
