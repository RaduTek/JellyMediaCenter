import { useState } from 'react';
import { CheckBox } from '../../components/check-box/CheckBox';
import { Spinner } from '../../components/spinner/Spinner';
import { CONTROLS, controlsSize, setControlsSize } from '../../lib/controls';
import { useFlag } from '../../lib/flag';
import {
    canVibrate,
    hapticsStrength,
    menuHaptics,
    setHapticsStrength,
    STRENGTH,
    tick,
} from '../../lib/haptics';
import { menuSounds } from '../../lib/sound';
import { Setting } from './Setting';

const SIZE = 'Size of mouse and touch controls';
const HAPTICS = 'Strength of menu haptics';

export function Interface() {
    const sounds = useFlag(menuSounds);
    const haptics = useFlag(menuHaptics);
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
            {canVibrate && (
                <CheckBox label="Menu haptics" on={haptics} onChange={menuHaptics.set} />
            )}
            {canVibrate && haptics && (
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
