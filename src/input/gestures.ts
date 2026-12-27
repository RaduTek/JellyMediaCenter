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
 * Turns touch drags and touchpad scrolling into one axis-locked gesture. "sideways" ignores fingers
 * that move up or down; a touchpad and a wheel still count in both directions.
 */
export function gestures(el: HTMLElement, h: Handlers, sideways = false) {
    let touch: {
        id: number;
        x: number;
        y: number;
        axis?: Axis;
        braked: boolean;
        trail: { t: number; p: number }[];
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
        touch.trail.push({ t: e.timeStamp, p });

        while (touch.trail.length > 2 && e.timeStamp - touch.trail[0].t > 90) {
            touch.trail.shift();
        }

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

        const a = trail[0];
        const b = trail[trail.length - 1];
        const fresh = b && e.timeStamp - b.t < 60;

        if (!fresh || b.t <= a.t) {
            h.end(axis, 0);

            return;
        }

        const perSecond = ((b.p - a.p) / (b.t - a.t)) * 1000;
        h.end(axis, perSecond);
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

    let wheel: { axis: Axis; sum: number; timer: number } | null = null;
    let lastNotch = 0;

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

        if (!wheel) {
            if (!e.deltaX && !e.deltaY) {
                return;
            }

            const axis = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? 'x' : 'y';
            wheel = { axis, sum: 0, timer: 0 };
            h.begin(wheel.axis);
        }

        wheel.sum += wheel.axis === 'x' ? e.deltaX : e.deltaY;
        h.move(wheel.axis, wheel.sum);
        clearTimeout(wheel.timer);

        // The touchpad supplies its own momentum, so just settle when it goes quiet.
        wheel.timer = window.setTimeout(() => {
            const axis = wheel!.axis;
            wheel = null;
            h.end(axis, 0);
        }, 110);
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
