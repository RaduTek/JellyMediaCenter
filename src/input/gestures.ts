type Axis = 'x' | 'y';

export interface Handlers {
    /** Movement in CSS pixels since the gesture began, positive towards later stops. */
    begin(axis: Axis): void;
    move(axis: Axis, travelled: number): void;
    end(axis: Axis, velocity: number): void;
    /**
     * A finger comes down. Tells whether that stopped something that was gliding on, in which case
     * the touch does nothing else, and "end" follows even if the finger does not move.
     */
    brake?(): boolean;
    /** One notch of a mouse wheel. */
    notch(axis: Axis, dir: 1 | -1): void;
}

interface Options {
    /**
     * Ignores fingers that move up or down. A touchpad and a wheel still count in both directions.
     */
    sideways?: boolean;
    /**
     * Two fingers on a touchpad count like one on the screen: also only sideways if that is set,
     * and a flick has a velocity when it ends.
     */
    touchpadFlicks?: boolean;
}

/** Where the gesture was at a time, in milliseconds and CSS pixels. */
type Trail = { t: number; p: number }[];

/** Adds to a trail, which only keeps what is recent enough to tell the speed. */
function record(trail: Trail, t: number, p: number) {
    trail.push({ t, p });

    while (trail.length > 2 && t - trail[0].t > 90) {
        trail.shift();
    }
}

/** In CSS pixels per second. */
function speedOf(trail: Trail) {
    const a = trail[0];
    const b = trail[trail.length - 1];

    return b && b.t > a.t ? ((b.p - a.p) / (b.t - a.t)) * 1000 : 0;
}

/** How far two fingers move on a touchpad before it is clear which way they go. */
const CLEAR = 8;
/** Without news for this many milliseconds the fingers have left the touchpad, or have stopped. */
const QUIET = 110;
/** A flick is recognised sooner, so that what it moves does not stop in between. */
const FLICK_QUIET = 45;
/** The least speed of a flick on a touchpad, in CSS pixels per second. */
const FLICK = 250;

/** A clicky mouse wheel, as opposed to a touchpad that reports many small distances. */
export function isNotch(e: WheelEvent) {
    // Read deltaMode before the deltas: Firefox only then reports wheel lines as lines.
    if (e.deltaMode !== WheelEvent.DOM_DELTA_PIXEL) {
        return true;
    }

    const raw = (e as unknown as { wheelDeltaY?: number }).wheelDeltaY ?? 0;

    return e.deltaX === 0 && Math.abs(e.deltaY) >= 50 && raw !== 0 && raw % 120 === 0;
}

/**
 * Turns touch drags and touchpad scrolling into one axis-locked gesture.
 */
export function gestures(el: HTMLElement, h: Handlers, options: Options = {}) {
    const { sideways = false, touchpadFlicks = false } = options;

    let touch: {
        id: number;
        x: number;
        y: number;
        axis?: Axis;
        braked: boolean;
        trail: Trail;
    } | null = null;

    let suppressClick = false;
    const follows = (axis: Axis) => axis === 'x' || !sideways;

    const down = (e: PointerEvent) => {
        if (e.pointerType === 'mouse' || touch) {
            return;
        }

        const braked = h.brake?.() ?? false;
        suppressClick = braked;
        touch = { id: e.pointerId, x: e.clientX, y: e.clientY, braked, trail: [] };
    };

    const move = (e: PointerEvent) => {
        if (!touch || e.pointerId !== touch.id) {
            return;
        }

        const dx = touch.x - e.clientX;
        const dy = touch.y - e.clientY;

        if (!touch.axis) {
            if (Math.hypot(dx, dy) < 9) {
                return;
            }

            touch.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
            // Start from here, so the content does not jump by the detection distance.
            touch.x = e.clientX;
            touch.y = e.clientY;
            suppressClick = true;
            el.setPointerCapture(e.pointerId);

            if (follows(touch.axis)) {
                h.begin(touch.axis);
            }

            return;
        }

        if (!follows(touch.axis)) {
            return;
        }

        const p = touch.axis === 'x' ? dx : dy;
        record(touch.trail, e.timeStamp, p);
        h.move(touch.axis, p);
    };

    const up = (e: PointerEvent) => {
        if (!touch || e.pointerId !== touch.id) {
            return;
        }

        const { axis, braked, trail } = touch;
        touch = null;

        if (!axis && !braked) {
            return;
        }

        // The browser may send a click right after the drag, or none at all; do not swallow a later
        // one.
        setTimeout(() => {
            suppressClick = false;
        }, 60);

        if (!axis || !follows(axis)) {
            if (braked) {
                h.end('x', 0);
            }

            return;
        }

        const latest = trail[trail.length - 1];
        const fresh = latest && e.timeStamp - latest.t < 60;
        h.end(axis, fresh ? speedOf(trail) : 0);
    };

    const click = (e: MouseEvent) => {
        if (!suppressClick) {
            return;
        }

        suppressClick = false;
        e.preventDefault();
        e.stopPropagation();
    };

    // A tap would move the focus even without its click.
    const mouseDown = (e: MouseEvent) => {
        if (suppressClick) {
            e.preventDefault();
        }
    };

    // A finger that rests on what it stopped is not asking for a menu.
    const contextMenu = (e: MouseEvent) => {
        if (touch?.braked) {
            e.preventDefault();
            e.stopPropagation();
        }
    };

    let wheel: {
        axis?: Axis;
        x: number;
        y: number;
        trail: Trail;
        timer: number;
    } | null = null;

    let lastNotch = 0;

    const scrolls = (axis?: Axis) => !!axis && (follows(axis) || !touchpadFlicks);

    const endScroll = (velocity: number) => {
        const axis = wheel?.axis;
        wheel = null;

        if (axis && scrolls(axis)) {
            h.end(axis, velocity);
        }
    };

    /**
     * Some systems let a flick run out by themselves and report that as more scrolling. It is slow
     * by the time that ends, so it does not go on twice.
     */
    const onQuiet = () => {
        const velocity = speedOf(wheel!.trail);

        if (Math.abs(velocity) > FLICK) {
            endScroll(velocity);
        } else {
            wheel!.timer = window.setTimeout(() => endScroll(0), QUIET - FLICK_QUIET);
        }
    };

    const scroll = (e: WheelEvent) => {
        wheel ??= { x: 0, y: 0, trail: [], timer: 0 };
        wheel.x += e.deltaX;
        wheel.y += e.deltaY;

        if (!wheel.axis) {
            // The first movement alone may point the wrong way.
            if (touchpadFlicks && Math.hypot(wheel.x, wheel.y) < CLEAR) {
                return;
            }

            wheel.axis = Math.abs(wheel.x) > Math.abs(wheel.y) ? 'x' : 'y';

            if (scrolls(wheel.axis)) {
                h.begin(wheel.axis);
            }
        }

        if (!scrolls(wheel.axis)) {
            return;
        }

        const travelled = wheel[wheel.axis];
        record(wheel.trail, e.timeStamp, travelled);
        h.move(wheel.axis, travelled);
    };

    const onWheel = (e: WheelEvent) => {
        // Pinch zoom.
        if (e.ctrlKey) {
            return;
        }

        e.preventDefault();

        if (isNotch(e)) {
            if (e.timeStamp - lastNotch < 60) {
                return;
            }

            lastNotch = e.timeStamp;
            const flat = Math.abs(e.deltaX) > Math.abs(e.deltaY);
            const x = e.shiftKey || flat;
            const d = flat ? e.deltaX : e.deltaY;

            if (d) {
                h.notch(x ? 'x' : 'y', d > 0 ? 1 : -1);
            }

            return;
        }

        if (!wheel && !e.deltaX && !e.deltaY) {
            return;
        }

        scroll(e);
        clearTimeout(wheel!.timer);

        wheel!.timer = touchpadFlicks
            ? window.setTimeout(onQuiet, FLICK_QUIET)
            : window.setTimeout(() => endScroll(0), QUIET);
    };

    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('mousedown', mouseDown, true);
    el.addEventListener('contextmenu', contextMenu, true);
    el.addEventListener('click', click, true);
    el.addEventListener('wheel', onWheel, { passive: false });

    return () => {
        clearTimeout(wheel?.timer);
        el.removeEventListener('pointerdown', down);
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerup', up);
        el.removeEventListener('pointercancel', up);
        el.removeEventListener('mousedown', mouseDown, true);
        el.removeEventListener('contextmenu', contextMenu, true);
        el.removeEventListener('click', click, true);
        el.removeEventListener('wheel', onWheel);
    };
}
