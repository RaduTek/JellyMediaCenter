/**
 * Position along a row of stops (menu rows, actions). Fingers and touchpads move it freely,
 * keys and mouse wheels move it by whole stops, and it always settles on a stop.
 */
export class Glide {
  pos: number;
  target: number;
  private v = 0;
  held = false;
  /** How firmly it is drawn to its target. */
  stiffness = 17;

  constructor(
    start: number,
    public count: number,
    /** Runs in a circle: positions carry on past the end, where the first stop follows the last. */
    public loop = false,
  ) {
    this.pos = this.target = start;
  }

  get stop() {
    if (this.loop) return ((Math.round(this.target) % this.count) + this.count) % this.count;
    return Math.max(0, Math.min(this.count - 1, Math.round(this.target)));
  }
  get resting() {
    return !this.held && this.pos === this.target;
  }

  to(stop: number) {
    this.held = false;
    this.target = this.loop ? Math.round(stop) : Math.max(0, Math.min(this.count - 1, stop));
  }

  /** Be somewhere else at once, without travelling there. */
  jump(stop: number) {
    this.to(stop);
    this.pos = this.target;
    this.v = 0;
  }

  /** Follow a finger. Past either end it gives, but only a little. */
  drag(pos: number) {
    const max = this.count - 1;
    const give = (over: number) => 0.35 * (1 - Math.exp(-over / 0.5));
    this.held = true;
    this.pos = this.loop ? pos : pos < 0 ? -give(-pos) : pos > max ? max + give(pos - max) : pos;
    this.target = this.pos;
    this.v = 0;
  }

  /** Let go: glide on in the direction of travel (stops per second), then settle. */
  release(velocity = 0, reach = 0.18) {
    this.held = false;
    this.v = velocity;
    this.to(Math.round(this.pos + velocity * reach));
  }

  /** Critically damped spring; matches the quarter-second feel of the original. */
  step(dt: number) {
    if (this.held) return;
    const w = this.stiffness;
    const x = this.pos - this.target;
    const k = (this.v + w * x) * dt;
    const decay = Math.exp(-w * dt);
    this.v = (this.v - w * k) * decay;
    this.pos = this.target + (x + k) * decay;
    if (Math.abs(this.pos - this.target) < 0.001 && Math.abs(this.v) < 0.02) {
      this.pos = this.target;
      this.v = 0;
    }
  }
}

type Axis = 'x' | 'y';
interface Handlers {
  /** Movement in CSS pixels since the gesture began, positive towards later stops. */
  begin(axis: Axis): void;
  move(axis: Axis, travelled: number): void;
  end(axis: Axis, velocity: number): void;
  /** One notch of a mouse wheel. */
  notch(axis: Axis, dir: 1 | -1): void;
}

/** A clicky mouse wheel, as opposed to a touchpad that reports many small distances. */
export function isNotch(e: WheelEvent) {
  // Read deltaMode before the deltas: Firefox only then reports wheel lines as lines.
  if (e.deltaMode !== WheelEvent.DOM_DELTA_PIXEL) return true;
  const raw = (e as unknown as { wheelDeltaY?: number }).wheelDeltaY ?? 0;
  return e.deltaX === 0 && Math.abs(e.deltaY) >= 50 && raw !== 0 && raw % 120 === 0;
}

/** Turns touch drags and touchpad scrolling into one axis-locked gesture. */
export function gestures(el: HTMLElement, h: Handlers) {
  let touch: { id: number; x: number; y: number; axis?: Axis; trail: { t: number; p: number }[] } | null = null;
  let suppressClick = false;

  const down = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' || touch) return;
    suppressClick = false;
    touch = { id: e.pointerId, x: e.clientX, y: e.clientY, trail: [] };
  };
  const move = (e: PointerEvent) => {
    if (!touch || e.pointerId !== touch.id) return;
    const dx = touch.x - e.clientX;
    const dy = touch.y - e.clientY;
    if (!touch.axis) {
      if (Math.hypot(dx, dy) < 9) return;
      touch.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      // Start from here, so the content does not jump by the detection distance.
      touch.x = e.clientX;
      touch.y = e.clientY;
      suppressClick = true;
      el.setPointerCapture(e.pointerId);
      h.begin(touch.axis);
      return;
    }
    const p = touch.axis === 'x' ? dx : dy;
    touch.trail.push({ t: e.timeStamp, p });
    while (touch.trail.length > 2 && e.timeStamp - touch.trail[0].t > 90) touch.trail.shift();
    h.move(touch.axis, p);
  };
  const up = (e: PointerEvent) => {
    if (!touch || e.pointerId !== touch.id) return;
    const { axis, trail } = touch;
    touch = null;
    if (!axis) return;
    // The browser may send a click right after the drag, or none at all; do not swallow a later one.
    setTimeout(() => (suppressClick = false), 60);
    const a = trail[0];
    const b = trail[trail.length - 1];
    const fresh = b && e.timeStamp - b.t < 60;
    h.end(axis, fresh && b.t > a.t ? ((b.p - a.p) / (b.t - a.t)) * 1000 : 0);
  };
  const click = (e: MouseEvent) => {
    if (!suppressClick) return;
    suppressClick = false;
    e.preventDefault();
    e.stopPropagation();
  };

  let wheel: { axis: Axis; sum: number; timer: number } | null = null;
  let lastNotch = 0;
  const onWheel = (e: WheelEvent) => {
    if (e.ctrlKey) return; // pinch zoom
    e.preventDefault();
    if (isNotch(e)) {
      if (e.timeStamp - lastNotch < 60) return;
      lastNotch = e.timeStamp;
      const x = e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY);
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (d) h.notch(x ? 'x' : 'y', d > 0 ? 1 : -1);
      return;
    }
    if (!wheel) {
      if (!e.deltaX && !e.deltaY) return;
      wheel = { axis: Math.abs(e.deltaX) > Math.abs(e.deltaY) ? 'x' : 'y', sum: 0, timer: 0 };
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
  el.addEventListener('click', click, true);
  el.addEventListener('wheel', onWheel, { passive: false });
  return () => {
    clearTimeout(wheel?.timer);
    el.removeEventListener('pointerdown', down);
    el.removeEventListener('pointermove', move);
    el.removeEventListener('pointerup', up);
    el.removeEventListener('pointercancel', up);
    el.removeEventListener('click', click, true);
    el.removeEventListener('wheel', onWheel);
  };
}
