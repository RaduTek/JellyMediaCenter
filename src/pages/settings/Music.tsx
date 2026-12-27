import { useState } from 'react';
import { Choice, RadioGroup } from '../../components/radio-group/RadioGroup';
import { MusicBackground, musicBackground, setMusicBackground } from '../../lib/musicBackground';
import { Setting } from './Setting';

const TITLE = 'Now Playing background';

const BACKGROUNDS: Choice<MusicBackground>[] = [
    { value: 'none', label: 'None' },
    { value: 'static', label: 'Static images' },
    { value: 'moving', label: 'Moving images' },
];

export function Music() {
    const [background, setBackground] = useState(musicBackground);

    const change = (next: MusicBackground) => {
        setMusicBackground(next);
        setBackground(next);
    };

    return (
        <Setting title={TITLE}>
            <RadioGroup
                label={TITLE}
                value={background}
                choices={BACKGROUNDS}
                first
                onChange={change}
            />
        </Setting>
    );
}
