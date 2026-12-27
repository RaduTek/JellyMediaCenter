import { BackBall, Orb } from '../../icons';
import { back, home, useCanGoBack } from '../../lib/router';
import { keepFocus } from './keepFocus';

interface Props {
    /** Neither can be used, because a dialog waits for its answer. */
    asking: boolean;
    /** There is no start menu yet. */
    noStart?: boolean;
}

/** Back and Start in the top left. They are grey while there is nowhere for them to lead. */
export function TopBalls({ asking, noStart }: Props) {
    const canGoBack = useCanGoBack();

    return (
        <div className="overlay top" onMouseDown={keepFocus}>
            <button
                className="ball small"
                aria-label="Back"
                title="Back"
                tabIndex={-1}
                disabled={asking || !canGoBack}
                onClick={back}
            >
                <BackBall />
            </button>
            <button
                className="ball"
                aria-label="Start"
                title="Start"
                tabIndex={-1}
                disabled={asking || noStart}
                onClick={home}
            >
                <Orb />
            </button>
        </div>
    );
}
