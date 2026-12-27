import { useState } from 'react';
import { CheckBox } from '../../components/check-box/CheckBox';
import { Choice, RadioGroup } from '../../components/radio-group/RadioGroup';
import { useFlag } from '../../lib/flag';
import { MusicBackground, musicBackground, setMusicBackground } from '../../lib/musicBackground';
import { musicSeekBar } from '../../lib/musicSeekBar';
import { Setting } from './Setting';

const TITLE = 'Now Playing background';

const BACKGROUNDS: Choice<MusicBackground>[] = [
    { value: 'none', label: 'None' },
    { value: 'static', label: 'Static images' },
    { value: 'moving', label: 'Moving images' },
];

export function Music() {
    const seekBar = useFlag(musicSeekBar);
    const [background, setBackground] = useState(musicBackground);

    const change = (next: MusicBackground) => {
        setMusicBackground(next);
        setBackground(next);
    };

    return (
        <>
            <CheckBox
                label="Show seek bar in Now Playing"
                on={seekBar}
                first
                onChange={musicSeekBar.set}
            />
            <Setting title={TITLE}>
                <RadioGroup
                    label={TITLE}
                    value={background}
                    choices={BACKGROUNDS}
                    onChange={change}
                />
            </Setting>
        </>
    );
}
