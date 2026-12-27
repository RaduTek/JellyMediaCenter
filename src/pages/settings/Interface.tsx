import { useState } from 'react';
import { CheckBox } from '../../components/check-box/CheckBox';
import { Spinner } from '../../components/spinner/Spinner';
import { CONTROLS, controlsSize, setControlsSize } from '../../lib/controls';
import { useFlag } from '../../lib/flag';
import { menuSounds } from '../../lib/sound';
import { Setting } from './Setting';

const SIZE = 'Size of mouse and touch controls';

export function Interface() {
    const sounds = useFlag(menuSounds);
    const [size, setSize] = useState(controlsSize);

    const resize = (percent: number) => {
        setControlsSize(percent);
        setSize(percent);
    };

    return (
        <>
            <CheckBox label="Menu sounds" on={sounds} first onChange={menuSounds.set} />
            <Setting title={SIZE}>
                <Spinner label={SIZE} value={size} {...CONTROLS} unit="%" onChange={resize} />
            </Setting>
        </>
    );
}
