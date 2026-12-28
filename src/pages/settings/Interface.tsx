import { useState } from 'react';
import { CheckBox } from '../../components/check-box/CheckBox';
import { Spinner } from '../../components/spinner/Spinner';
import { CONTROLS, controlsSize, setControlsSize } from '../../lib/controls';
import { useFlag } from '../../lib/flag';
import {
    hapticsStrength,
    hasHaptics,
    menuHaptics,
    setHapticsStrength,
    STRENGTH,
    tick,
} from '../../lib/haptics';
import { animatedBackdrop } from '../../lib/motion';
import { menuSounds } from '../../lib/sound';
import { builtInVolume } from '../../player/volume';
import { Setting } from './Setting';

const SIZE = 'Size of mouse and touch controls';
const HAPTICS = 'Strength of menu haptics';

export function Interface() {
    const sounds = useFlag(menuSounds);
    const haptics = useFlag(menuHaptics);
    const volume = useFlag(builtInVolume);
    const animated = useFlag(animatedBackdrop);
    const [strength, setStrength] = useState(hapticsStrength);
    const [size, setSize] = useState(controlsSize);

    const resize = (percent: number) => {
        setControlsSize(percent);
        setSize(percent);
    };

    const strengthen = (next: number) => {
        setHapticsStrength(next);
        setStrength(next);
        // Also felt when it was typed.
        tick();
    };

    return (
        <>
            <CheckBox label="Menu sounds" on={sounds} first onChange={menuSounds.set} />
            {hasHaptics() && (
                <CheckBox label="Menu haptics" on={haptics} onChange={menuHaptics.set} />
            )}
            <CheckBox
                label="Use built-in volume control"
                on={volume}
                onChange={builtInVolume.set}
            />
            <CheckBox
                label="Enable animated background"
                on={animated}
                onChange={animatedBackdrop.set}
            />
            {hasHaptics() && haptics && (
                <Setting title={HAPTICS}>
                    <Spinner label={HAPTICS} value={strength} {...STRENGTH} onChange={strengthen} />
                </Setting>
            )}
            <Setting title={SIZE}>
                <Spinner label={SIZE} value={size} {...CONTROLS} unit="%" onChange={resize} />
            </Setting>
        </>
    );
}
