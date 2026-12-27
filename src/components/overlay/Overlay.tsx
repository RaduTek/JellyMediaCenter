import { useEffect, useRef } from 'react';
import { PauseBall, PlayBall, TRANSPORT } from '../../icons';
import { watchControls } from '../../lib/controls';
import { useFlag } from '../../lib/flag';
import { useInfo } from '../../lib/info';
import { useSelection } from '../../lib/selection';
import { player } from '../../player/Player';
import { isPlayable, playOrPause } from '../../player/actions';
import { usePlayer } from '../../player/usePlayer';
import { builtInVolume } from '../../player/volume';
import { FullScreenKey } from './FullScreenKey';
import { keepFocus } from './keepFocus';
import { TopBalls } from './TopBalls';
import { VolumeKey } from './VolumeKey';

/**
 * The mouse and touch controls, identical on every screen: back and Start in the top left, full
 * screen in the top right, where the original has its window controls, and transport in the bottom
 * right. CSS hides them while a keyboard or remote is in use. While a dialog asks something, back
 * and Start are grey and the transport controls are gone.
 */
export function Overlay({ asking }: { asking: boolean }) {
    const s = usePlayer();
    const selection = useSelection();
    const info = useInfo();
    const volume = useFlag(builtInVolume);
    const active = !!s.item;
    const playing = active && !s.paused;
    const seekable = active && !s.ended;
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
            <TopBalls asking={asking} />
            <FullScreenKey />
            <div className="overlay bottom" ref={bar} onMouseDown={keepFocus}>
                {/* Stands where the original has recording and channels, which need live TV. */}
                <div>{key('Details', 'info', info ?? undefined)}</div>
                <i />
                <div>{key('Stop', 'stop', () => void player.stop())}</div>
                <i />
                <div>
                    {key('Rewind', 'rewind', () => player.skip(-10), seekable)}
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
                    {key('Fast forward', 'forward', () => player.skip(30), seekable)}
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
