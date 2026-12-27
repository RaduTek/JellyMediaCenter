/** Reads game controllers. Buttons have the names they have on an Xbox controller. */
export type Button =
    | 'up'
    | 'down'
    | 'left'
    | 'right'
    | 'a'
    | 'b'
    | 'x'
    | 'y'
    | 'lb'
    | 'rb'
    | 'lt'
    | 'rt'
    | 'view'
    | 'menu'
    | 'ls'
    | 'rs'
    | 'louder'
    | 'quieter';

/** Their places in the "standard" layout, into which browsers translate the usual controllers. */
const PLACES: [Button, number][] = [
    ['a', 0],
    ['b', 1],
    ['x', 2],
    ['y', 3],
    ['lb', 4],
    ['rb', 5],
    ['lt', 6],
    ['rt', 7],
    ['view', 8],
    ['menu', 9],
    ['ls', 10],
    ['rs', 11],
    ['up', 12],
    ['down', 13],
    ['left', 14],
    ['right', 15],
];

const TRIGGERS: Button[] = ['lt', 'rt'];

/** How far a trigger or a stick has to go to count as pressed, and how far back to be let go. */
const PRESSED = 0.55;
const RELEASED = 0.4;

const isStandard = (pad: Gamepad | null): pad is Gamepad => pad?.mapping === 'standard';

/** The controllers that can be used. Browsers only offer this on secure pages. */
export function connectedPads() {
    try {
        return (navigator.getGamepads?.() ?? []).filter(isStandard);
    } catch {
        // Not allowed where the page is embedded.
        return [];
    }
}

/** The direction of the left stick: the one it leans to most. */
function leaning(x: number, y: number): Button {
    if (Math.abs(x) > Math.abs(y)) {
        return x < 0 ? 'left' : 'right';
    }

    return y < 0 ? 'up' : 'down';
}

/** Everything that is pressed, on any of them. "before" is what was pressed the last time. */
export function pressedOn(pads: Gamepad[], before: ReadonlySet<Button>) {
    const pressed = new Set<Button>();
    const limit = (button: Button) => (before.has(button) ? RELEASED : PRESSED);

    for (const { buttons, axes } of pads) {
        for (const [button, place] of PLACES) {
            const state = buttons[place];
            const analog = TRIGGERS.includes(button);
            const down = analog ? state?.value > limit(button) : state?.pressed;

            if (down) {
                pressed.add(button);
            }
        }

        const [x = 0, y = 0, , volume = 0] = axes;
        const way = leaning(x, y);

        if (Math.max(Math.abs(x), Math.abs(y)) > limit(way)) {
            pressed.add(way);
        }

        const turn = volume < 0 ? 'louder' : 'quieter';

        if (Math.abs(volume) > limit(turn)) {
            pressed.add(turn);
        }
    }

    return pressed;
}

/** How far the right trigger is pressed beyond the left one, from -1 to 1. */
export function triggersOf(pads: Gamepad[]) {
    const sums = pads.map(({ buttons }) => (buttons[7]?.value ?? 0) - (buttons[6]?.value ?? 0));

    return sums.reduce((most, now) => (Math.abs(now) > Math.abs(most) ? now : most), 0);
}
