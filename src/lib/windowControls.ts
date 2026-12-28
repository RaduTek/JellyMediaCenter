import { screenSize } from './screen';

interface WindowControlsOverlay extends EventTarget {
    readonly visible: boolean;
    getTitlebarAreaRect(): DOMRect;
}

interface NavigatorWithOverlay extends Navigator {
    readonly windowControlsOverlay?: WindowControlsOverlay;
}

const root = document.documentElement;
const fullscreenMedia = window.matchMedia('(display-mode: fullscreen)');

function inFullscreen() {
    return !!document.fullscreenElement || fullscreenMedia.matches;
}

function clear() {
    delete root.dataset.titlebar;
    delete root.dataset.titlebarRight;
    root.style.removeProperty('--titlebar-height');
    root.style.removeProperty('--titlebar-left-width');
    root.style.removeProperty('--titlebar-right-width');
    root.style.removeProperty('--titlebar-left-top');
}

function measure(overlay: WindowControlsOverlay) {
    if (!overlay.visible || inFullscreen()) {
        clear();

        return;
    }

    const rect = overlay.getTitlebarAreaRect();

    if (rect.height <= 0) {
        clear();

        return;
    }

    const barX = Math.max(0, (innerWidth - screenSize.width) / 2);
    const barY = Math.max(0, (innerHeight - screenSize.height) / 2);
    const bottom = rect.y + rect.height;

    // Native controls only overlap the app when they reach below any top letterbox bar.
    const reachesApp = bottom > barY;
    const leftControls = Math.max(0, rect.x);
    const rightControls = Math.max(0, innerWidth - rect.x - rect.width);
    const hasLeftControls = reachesApp && leftControls > barX;
    const leftTop = hasLeftControls ? bottom - barY : 0;

    root.dataset.titlebar = leftControls > 0 ? 'left' : 'right';

    if (rightControls > 0) {
        root.dataset.titlebarRight = '';
    } else {
        delete root.dataset.titlebarRight;
    }

    root.style.setProperty('--titlebar-height', `${bottom}px`);
    root.style.setProperty('--titlebar-left-width', `${leftControls}px`);
    root.style.setProperty('--titlebar-right-width', `${rightControls}px`);
    root.style.setProperty('--titlebar-left-top', `${leftTop}px`);
}

/**
 * Tracks the desktop PWA window controls overlay so the app's own top-corner buttons stay clear of
 * the native window buttons on both Windows/Linux (right) and macOS (left).
 */
export function watchWindowControls() {
    const overlay = (navigator as NavigatorWithOverlay).windowControlsOverlay;

    if (!overlay) {
        return;
    }

    const update = () => measure(overlay);
    update();
    overlay.addEventListener('geometrychange', update);
    window.addEventListener('resize', update);
    document.addEventListener('fullscreenchange', update);
    fullscreenMedia.addEventListener('change', update);
}
