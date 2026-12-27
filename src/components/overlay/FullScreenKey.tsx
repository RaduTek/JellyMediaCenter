import { TRANSPORT } from '../../icons';
import { useFlag } from '../../lib/flag';
import {
    canFullscreen,
    hideFullscreenButton,
    toggleFullscreen,
    useFullscreen,
} from '../../lib/fullscreen';
import { keepFocus } from './keepFocus';

/** In the top right, where the original has its window controls. */
export function FullScreenKey() {
    const fullscreen = useFullscreen();
    const hideButton = useFlag(hideFullscreenButton);

    if (!canFullscreen || (fullscreen && hideButton)) {
        return null;
    }

    const label = fullscreen ? 'Leave full screen' : 'Full screen';
    const Icon = fullscreen ? TRANSPORT.restore : TRANSPORT.maximize;

    return (
        <div className="overlay window" onMouseDown={keepFocus}>
            <button
                className="tkey"
                aria-label={label}
                title={label}
                tabIndex={-1}
                onClick={toggleFullscreen}
            >
                <Icon />
            </button>
        </div>
    );
}
