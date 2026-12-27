import { still } from '../lib/motion';

/**
 * What happens to a common button (class "btn") when it is activated: a streak of light crosses it.
 * It always takes the same time, however wide the button is.
 */
const SWOOSH = 200;

export function swoosh(button: HTMLElement) {
    if (still()) {
        return;
    }

    button.querySelector('.swoosh')?.remove();
    const clip = document.createElement('span');
    clip.className = 'swoosh';
    const light = clip.appendChild(document.createElement('i'));
    button.append(clip);

    // From just outside the left edge to just outside the right one.
    const flight = light.animate(
        { transform: [`translateX(${-light.offsetWidth}px)`, `translateX(${clip.offsetWidth}px)`] },
        { duration: SWOOSH, fill: 'both' },
    );

    flight.onfinish = () => clip.remove();
}

let waiting = false;

/**
 * For buttons that disappear when used: lets the light pass first. Further presses meanwhile do not
 * count.
 */
export function afterSwoosh(run: () => void) {
    if (waiting) {
        return;
    }

    waiting = true;

    setTimeout(
        () => {
            waiting = false;
            run();
        },
        still() ? 0 : SWOOSH,
    );
}
