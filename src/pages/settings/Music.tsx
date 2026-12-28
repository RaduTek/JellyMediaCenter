import { useState } from 'react';
import { CheckBox } from '../../components/check-box/CheckBox';
import { Choice, RadioGroup } from '../../components/radio-group/RadioGroup';
import { useFlag } from '../../lib/flag';
import { MusicBackground, musicBackground, setMusicBackground } from '../../lib/musicBackground';
import { musicSeekBar } from '../../lib/musicSeekBar';
import {
    setVisualizationSongInfo,
    VisualizationSongInfo,
    visualizationSongInfo,
} from '../../lib/visualization';
import { Setting } from './Setting';

const TITLE = 'Now Playing background';
const VIZ_INFO_TITLE = 'Show song information during visualizations';

const BACKGROUNDS: Choice<MusicBackground>[] = [
    { value: 'none', label: 'None' },
    { value: 'static', label: 'Static images' },
    { value: 'moving', label: 'Moving images' },
];

const VIZ_INFO_MODES: Choice<VisualizationSongInfo>[] = [
    { value: 'edges', label: 'At beginning and end of song' },
    { value: 'always', label: 'Always' },
    { value: 'never', label: 'Never' },
];

export function Music() {
    const seekBar = useFlag(musicSeekBar);
    const [background, setBackground] = useState(musicBackground);
    const [vizInfo, setVizInfo] = useState(visualizationSongInfo);

    const change = (next: MusicBackground) => {
        setMusicBackground(next);
        setBackground(next);
    };

    const changeVizInfo = (next: VisualizationSongInfo) => {
        setVisualizationSongInfo(next);
        setVizInfo(next);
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
            <Setting title={VIZ_INFO_TITLE}>
                <RadioGroup
                    label={VIZ_INFO_TITLE}
                    value={vizInfo}
                    choices={VIZ_INFO_MODES}
                    onChange={changeVizInfo}
                />
            </Setting>
        </>
    );
}
