import { useState } from 'react';
import { CheckBox } from '../../components/check-box/CheckBox';
import { Choice, RadioGroup } from '../../components/radio-group/RadioGroup';
import { useFlag } from '../../lib/flag';
import {
    canFullscreen,
    hideFullscreenButton,
    toggleFullscreen,
    useFullscreen,
} from '../../lib/fullscreen';
import { Aspect, aspect, setAspect } from '../../lib/screen';
import { Setting } from './Setting';

const SHAPES: Choice<Aspect>[] = [
    { value: 'full', label: 'Fill the window' },
    { value: '16:9', label: '16:9' },
    { value: '4:3', label: '4:3' },
];

export function Display() {
    const fullscreen = useFullscreen();
    const hidden = useFlag(hideFullscreenButton);
    const [shape, setShape] = useState(aspect);

    const reshape = (next: Aspect) => {
        setAspect(next);
        setShape(next);
    };

    return (
        <>
            {canFullscreen && (
                <>
                    <CheckBox
                        label="Full screen"
                        on={fullscreen}
                        first
                        onChange={toggleFullscreen}
                    />
                    <CheckBox
                        label="Hide full screen button when in full screen"
                        on={hidden}
                        onChange={hideFullscreenButton.set}
                    />
                </>
            )}
            <Setting title="Aspect ratio">
                <RadioGroup
                    label="Aspect ratio"
                    value={shape}
                    choices={SHAPES}
                    first={!canFullscreen}
                    onChange={reshape}
                />
            </Setting>
        </>
    );
}
