import { useState } from 'react';
import { signOut } from '../../api/auth';
import { VERSION } from '../../api/constants';
import { getSession } from '../../api/session';
import { Spinner } from '../../components/spinner/Spinner';
import { CONTROLS, controlsSize, setControlsSize } from '../../lib/controls';
import { toggleFullscreen } from '../../lib/fullscreen';
import { setSounds, soundsOn } from '../../lib/sound';

export function Settings() {
    const [sounds, set] = useState(soundsOn);
    const [size, setSize] = useState(controlsSize);
    const s = getSession()!;

    const resize = (percent: number) => {
        setControlsSize(percent);
        setSize(percent);
    };

    return (
        <main className="screen details settings">
            <h1>settings</h1>
            <div className="setting">
                <h2>Size of mouse and touch controls</h2>
                <Spinner
                    label="Size of mouse and touch controls"
                    value={size}
                    {...CONTROLS}
                    unit="%"
                    onChange={resize}
                />
            </div>
            <div className="actions">
                <button
                    className="btn"
                    data-nav
                    data-autofocus
                    autoFocus
                    onClick={() => {
                        setSounds(!sounds);
                        set(!sounds);
                    }}
                >
                    Menu Sounds <small>{sounds ? 'on' : 'off'}</small>
                </button>
                <button className="btn" data-nav onClick={toggleFullscreen}>
                    Full Screen
                </button>
                <button className="btn" data-nav onClick={() => void signOut()}>
                    Sign Out
                </button>
            </div>
            <p className="facts">
                Signed in to {s.serverName} as {s.userName}. Version {VERSION}.
            </p>
        </main>
    );
}
