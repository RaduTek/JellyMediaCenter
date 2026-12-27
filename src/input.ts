/**
 * Which kind of input is in use. The remote-control layout ("keys") shows no on-screen
 * controls; moving the mouse or touching the screen ("pointer") brings up the overlay.
 */
type Mode = 'keys' | 'pointer';
const root = document.documentElement;
root.dataset.input = 'keys';

const set = (mode: Mode) => {
  if (root.dataset.input !== mode) root.dataset.input = mode;
};

let last = { x: -1, y: -1 };
let idle = 0;
const awake = () => {
  delete root.dataset.idle;
  clearTimeout(idle);
  idle = window.setTimeout(() => (root.dataset.idle = ''), 4000);
};

/** True only when the pointer really travelled; browsers also fire moves when content shifts under it. */
export function pointerMoved(e: MouseEvent) {
  const moved = last.x >= 0 && (Math.abs(e.screenX - last.x) > 1 || Math.abs(e.screenY - last.y) > 1);
  if (moved || last.x < 0) last = { x: e.screenX, y: e.screenY };
  return moved;
}

/**
 * One pixel of the original's 1366 x 768 layout. Set from here because browsers round
 * small viewport-based lengths, which would shrink everything built from it.
 */
export const unit = () => Math.min(innerHeight / 768, innerWidth / 1024);
const measure = () => root.style.setProperty('--u', `${unit()}px`);
measure();
window.addEventListener('resize', measure);

export function watchInput() {
  const key = (e: KeyboardEvent) => {
    if (['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return;
    // Typing in a text box does not mean the mouse was put down.
    if (e.target instanceof HTMLInputElement && e.key.length === 1) return;
    set('keys');
    awake();
  };
  const down = () => {
    set('pointer');
    awake();
  };
  window.addEventListener('keydown', key, true);
  window.addEventListener('pointerdown', down, true);
  return () => {
    window.removeEventListener('keydown', key, true);
    window.removeEventListener('pointerdown', down, true);
  };
}
export const showOverlay = () => {
  set('pointer');
  awake();
};
