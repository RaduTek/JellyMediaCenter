import { getSession } from '../api/session';
import { isAsking } from '../lib/dialog';
import { toggleFullscreen } from '../lib/fullscreen';
import { setMotor } from '../lib/haptics';
import { backBy, go, home } from '../lib/router';
import { sound } from '../lib/sound';
import { stepTabs } from '../lib/tabSteps';
import { player } from '../player/Player';
import { Button, connectedPads, pressedOn, seekingOf } from './pad';

/**
 * Game controllers. Most buttons stand for a key, so that every screen treats them as it treats the
 * keyboard. Browsers report no presses, so the state is read with every frame.
 */

/** Milliseconds until a held button repeats, and between two steps. See also input/repeat.ts. */
const WAIT = 400;
const STEP = 210;
const VOLUME_STEP = 80;

/** Triggers and a right stick that are hardly touched do nothing. */
const SLACK = 0.1;
/** Seconds in which a trigger that is pressed all the way crosses the whole film or song. */
const CROSSING = 20;
/** The least a fully pressed trigger moves, in seconds per second. */
const SLOWEST = 30;

/** What can be used while a dialog waits for its answer. */
const IN_DIALOG: Button[] = ['up', 'down', 'left', 'right', 'a', 'b', 'rs', 'louder', 'quieter'];

const onPlayer = () => location.hash.startsWith('#/playing');

/** Whether the triggers move what is playing, instead of turning pages. */
const scrubs = () => onPlayer() && !document.querySelector('[data-modal]');

/** Presses a key on whatever is selected. Tells whether nothing on the page made use of it. */
function send(type: 'keydown' | 'keyup', key: string, more: KeyboardEventInit = {}) {
    const target = document.activeElement ?? document.body;
    const event = new KeyboardEvent(type, { key, bubbles: true, cancelable: true, ...more });

    return target.dispatchEvent(event);
}

/** What the browser itself does when Enter is really pressed. */
function pressEnter() {
    const selected = document.activeElement;
    const unused = send('keydown', 'Enter');
    send('keyup', 'Enter');

    if (!unused) {
        return;
    }

    if (selected instanceof HTMLInputElement) {
        selected.form?.requestSubmit();
    } else if (selected instanceof HTMLElement && selected !== document.body) {
        selected.click();
    }
}

/** The player, or from there the list of songs, and back again. */
function openPlayer() {
    const { item } = player.state;
    const music = item?.MediaType === 'Audio';

    if (!item || (onPlayer() && !music)) {
        return;
    }

    const list = location.hash.match(/^#\/queue(\/.+)?/);
    void sound('select');

    if (list) {
        backBy(list[1] ? 2 : 1, 'playing');
    } else {
        go(onPlayer() ? 'queue' : 'playing');
    }
}

function goHome() {
    if (getSession()) {
        home();
    }
}

/** Beside the current one: a song, a moment of a film, or a tab. */
function step(by: 1 | -1) {
    if (onPlayer()) {
        send('keydown', by > 0 ? 'f' : 'b', { ctrlKey: true });
    } else {
        stepTabs(by);
    }
}

interface Action {
    /** The key it stands for, which is held for as long as the button is. */
    key?: string;
    run?: () => void;
    /** Milliseconds between two steps while it is held. */
    every?: number;
}

const ACTIONS: Record<Button, Action> = {
    up: { key: 'ArrowUp', every: STEP },
    down: { key: 'ArrowDown', every: STEP },
    left: { key: 'ArrowLeft', every: STEP },
    right: { key: 'ArrowRight', every: STEP },
    a: { run: pressEnter },
    b: { key: 'Escape' },
    x: { run: () => send('keydown', 'p', { ctrlKey: true }) },
    y: { run: openPlayer },
    lb: { run: () => step(-1) },
    rb: { run: () => step(1) },
    lt: { key: 'PageUp', every: STEP },
    rt: { key: 'PageDown', every: STEP },
    view: { run: goHome },
    menu: { run: () => send('keydown', 'd', { ctrlKey: true }) },
    ls: { run: toggleFullscreen },
    rs: { key: 'F8' },
    louder: { key: 'F10', every: VOLUME_STEP },
    quieter: { key: 'F9', every: VOLUME_STEP },
};

function act(button: Button, repeat: boolean) {
    const { key, run } = ACTIONS[button];
    const trigger = button === 'lt' || button === 'rt';
    const blocked = isAsking() && !IN_DIALOG.includes(button);

    if (blocked || (trigger && scrubs())) {
        return;
    }

    run?.();

    if (key) {
        send('keydown', key, { repeat });
    }
}

/** Buttons that are down, and when each of them repeats. */
const held = new Map<Button, number>();
let before: ReadonlySet<Button> = new Set();
let frame = 0;
let last = 0;
/** The page was not in use: what is down now was not meant for it. */
let away = false;
/** The triggers and the right stick have to be let go first. */
let seekingMuted = false;
/** The controller was used last, not the keyboard or a pointer. */
let inUse = false;

function letGo(button: Button) {
    const { key } = ACTIONS[button];
    held.delete(button);

    if (key) {
        send('keyup', key);
    }
}

function letGoOfAll() {
    [...held.keys()].forEach(letGo);
    before = new Set();
    player.endScrub();
}

function updateButtons(pressed: ReadonlySet<Button>, now: number) {
    for (const button of held.keys()) {
        if (!pressed.has(button)) {
            letGo(button);
        }
    }

    for (const button of pressed) {
        const due = held.get(button);
        const { every } = ACTIONS[button];

        if (!before.has(button)) {
            inUse = true;
            held.set(button, every ? now + WAIT : Infinity);
            act(button, false);
        } else if (due !== undefined && every && now >= due) {
            held.set(button, now + every);
            act(button, true);
        }
    }
}

function updateSeeking(value: number, seconds: number) {
    const force = Math.max(0, Math.abs(value) - SLACK) / (1 - SLACK);

    if (!force) {
        seekingMuted = false;
    }

    if (!force || seekingMuted || !scrubs() || isAsking()) {
        player.endScrub();

        return;
    }

    const fastest = Math.max(SLOWEST, player.state.duration / CROSSING);
    inUse = true;
    player.scrub(Math.sign(value) * force ** 1.5 * fastest * seconds);
}

function read(now: number) {
    const pads = connectedPads();

    if (!pads.length) {
        frame = 0;
        letGoOfAll();

        return;
    }

    frame = requestAnimationFrame(read);
    const seconds = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;

    if (!document.hasFocus()) {
        if (!away) {
            letGoOfAll();
        }

        away = true;

        return;
    }

    const pressed = pressedOn(pads, before);

    if (away) {
        away = false;
        seekingMuted = true;
    } else {
        updateButtons(pressed, now);
    }

    before = pressed;
    updateSeeking(seekingOf(pads), seconds);
}

/** A light click of the motors. Tells whether the controller is what is being used. */
function click(strength: number) {
    if (!inUse) {
        return false;
    }

    for (const { vibrationActuator } of connectedPads()) {
        vibrationActuator
            ?.playEffect('dual-rumble', {
                duration: 30,
                weakMagnitude: strength,
                strongMagnitude: strength / 2,
            })
            .catch(() => {});
    }

    return true;
}

/** Call it after limitKeyRepeat. A controller is only reported once a button on it was pressed. */
export function watchControllers() {
    const start = () => {
        const pads = connectedPads();

        if (pads.length && !frame) {
            last = performance.now();
            frame = requestAnimationFrame(read);
        }

        setMotor(pads.some((pad) => pad.vibrationActuator) ? click : null);
    };

    const other = (e: Event) => {
        const moved = !(e instanceof PointerEvent) || e.type !== 'pointermove' || e.movementX;

        if (e.isTrusted && moved) {
            inUse = false;
        }
    };

    window.addEventListener('gamepadconnected', start);
    window.addEventListener('gamepaddisconnected', start);
    window.addEventListener('keydown', other, true);
    window.addEventListener('pointerdown', other, true);
    window.addEventListener('pointermove', other, true);
    start();
}
