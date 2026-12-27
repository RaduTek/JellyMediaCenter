import { useEffect, useRef } from 'react';
import { BackBall, Orb, PauseBall, PlayBall, TRANSPORT } from '../../icons';
import { watchControls } from '../../lib/controls';
import { back, home } from '../../lib/router';
import { useSelection } from '../../lib/selection';
import { player } from '../../player/Player';
import { isPlayable, playOrPause } from '../../player/actions';
import { usePlayer } from '../../player/usePlayer';

/** Clicking a control must not take the selection away from the screen underneath. */
const keepFocus = (e: React.MouseEvent) => e.preventDefault();

/**
 * The mouse and touch controls, identical on every screen: back and Start in the top left,
 * transport in the bottom right. CSS hides them while a keyboard or remote is in use.
 */
export function Overlay() {
    const s = usePlayer();
    const selection = useSelection();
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
            <div className="overlay bottom" ref={bar} onMouseDown={keepFocus}>
                {/* Recording and channels belong to live TV, which is not there yet. */}
                <div>
                    {key('Record', 'record')}
                    {key('Guide', 'guide')}
                    {key('Channel down', 'minus')}
                    {key('Channel up', 'plus')}
                </div>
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
                <i />
                <div>
                    {key(
                        s.muted ? 'Unmute' : 'Mute',
                        s.muted ? 'muted' : 'sound',
                        () => player.toggleMute(),
                        true,
                    )}
                    {key('Volume down', 'minus', () => player.setVolume(s.volume - 0.05), true)}
                    {key('Volume up', 'plus', () => player.setVolume(s.volume + 0.05), true)}
                </div>
            </div>
        </>
    );
}
