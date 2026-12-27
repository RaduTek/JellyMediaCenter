import { BackBall, Orb } from '../../icons';
import { back, home } from '../../lib/router';
import { keepFocus } from './keepFocus';

/** Back and Start in the top left. They are grey while there is nowhere for them to lead. */
export function TopBalls({ disabled }: { disabled?: boolean }) {
    return (
        <div className="overlay top" onMouseDown={keepFocus}>
            <button
                className="ball small"
                aria-label="Back"
                title="Back"
                tabIndex={-1}
                disabled={disabled}
                onClick={back}
            >
                <BackBall />
            </button>
            <button
                className="ball"
                aria-label="Start"
                title="Start"
                tabIndex={-1}
                disabled={disabled}
                onClick={home}
            >
                <Orb />
            </button>
        </div>
    );
}
