import { useState } from 'react';
import { signOut } from '../../api/auth';
import { VERSION } from '../../api/constants';
import { getSession } from '../../api/session';
import { FadedTitle } from '../../components/faded-title/FadedTitle';
import { Choice, RadioGroup } from '../../components/radio-group/RadioGroup';
import { Spinner } from '../../components/spinner/Spinner';
import { CONTROLS, controlsSize, setControlsSize } from '../../lib/controls';
import { toggleFullscreen } from '../../lib/fullscreen';
import { Aspect, aspect, setAspect } from '../../lib/screen';
import { setSounds, soundsOn } from '../../lib/sound';

const SHAPES: Choice<Aspect>[] = [
    { value: 'full', label: 'Fill the window' },
    { value: '16:9', label: '16:9' },
    { value: '4:3', label: '4:3' },
];

export function Settings() {
    const [sounds, set] = useState(soundsOn);
    const [size, setSize] = useState(controlsSize);
    const [shape, setShape] = useState(aspect);
    const s = getSession()!;

    const resize = (percent: number) => {
        setControlsSize(percent);
        setSize(percent);
    };

    const reshape = (next: Aspect) => {
        setAspect(next);
        setShape(next);
    };

    const toggleSounds = () => {
        setSounds(!sounds);
        set(!sounds);
    };

    return (
        <main className="screen settings">
            <div className="settings-stage">
                <FadedTitle>settings</FadedTitle>
                <div className="settings-content">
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
                    <div className="setting">
                        <h2>Aspect ratio</h2>
                        <RadioGroup
                            label="Aspect ratio"
                            value={shape}
                            choices={SHAPES}
                            onChange={reshape}
                        />
                    </div>
                    <div className="actions">
                        <button
                            className="btn"
                            data-nav
                            data-autofocus
                            autoFocus
                            onClick={toggleSounds}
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
                </div>
            </div>
        </main>
    );
}
