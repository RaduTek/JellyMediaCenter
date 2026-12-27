import { CheckBox } from '../../components/check-box/CheckBox';
import { Choice, RadioGroup } from '../../components/radio-group/RadioGroup';
import { Spinner } from '../../components/spinner/Spinner';
import { useFlag } from '../../lib/flag';
import {
    setSubtitleBold,
    setSubtitleOpacity,
    setSubtitleSize,
    setSubtitleStyle,
    SUBTITLE_OPACITY,
    SUBTITLE_SIZE,
    subtitlesEnabled,
    SubtitleStyle,
    useSubtitleSettings,
} from '../../lib/subtitles';
import { Setting } from './Setting';

const SIZE = 'Subtitle size';
const STYLE = 'Subtitle style';
const OPACITY = 'Background opacity';

const STYLES: Choice<SubtitleStyle>[] = [
    { value: 'shadow', label: 'Shadowed text' },
    { value: 'background', label: 'Background' },
];

export function Videos() {
    const enabled = useFlag(subtitlesEnabled);
    const { size, style, opacity, bold } = useSubtitleSettings();

    return (
        <>
            <CheckBox
                label="Enable subtitles by default"
                on={enabled}
                first
                onChange={subtitlesEnabled.set}
            />
            <CheckBox label="Bold font" on={bold} onChange={setSubtitleBold} />
            <Setting title={SIZE}>
                <Spinner
                    label={SIZE}
                    value={size}
                    {...SUBTITLE_SIZE}
                    unit="%"
                    onChange={setSubtitleSize}
                />
            </Setting>
            <Setting title={STYLE}>
                <RadioGroup
                    label={STYLE}
                    value={style}
                    choices={STYLES}
                    onChange={setSubtitleStyle}
                />
            </Setting>
            {style === 'background' && (
                <Setting title={OPACITY}>
                    <Spinner
                        label={OPACITY}
                        value={opacity}
                        {...SUBTITLE_OPACITY}
                        unit="%"
                        onChange={setSubtitleOpacity}
                    />
                </Setting>
            )}
        </>
    );
}
