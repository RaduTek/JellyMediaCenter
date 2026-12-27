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
import { hasFullScreenNotice, showFullScreenNotice } from '../../lib/fullScreenNotice';
import { Setting } from './Setting';

const SHAPES: Choice<Aspect>[] = [
    { value: 'full', label: 'Fill the window' },
    { value: '16:9', label: '16:9' },
    { value: '4:3', label: '4:3' },
];

export function Display() {
    const fullscreen = useFullscreen();
    const hidden = useFlag(hideFullscreenButton);
    const notice = useFlag(showFullScreenNotice);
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
            {hasFullScreenNotice && (
                <CheckBox
                    label="Show full screen notice when the app opens"
                    on={notice}
                    first={!canFullscreen}
                    onChange={showFullScreenNotice.set}
                />
            )}
            <Setting title="Aspect ratio">
                <RadioGroup
                    label="Aspect ratio"
                    value={shape}
                    choices={SHAPES}
                    first={!canFullscreen && !hasFullScreenNotice}
                    onChange={reshape}
                />
            </Setting>
        </>
    );
}
