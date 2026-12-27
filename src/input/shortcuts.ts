import { getViews } from '../api/library';
import { getSession } from '../api/session';
import { isAsking } from '../lib/dialog';
import { toggleFullscreen } from '../lib/fullscreen';
import { go } from '../lib/router';
import { sound } from '../lib/sound';
import { player } from '../player/Player';
import { playOrPause } from '../player/actions';
import { askForMenu } from './askForMenu';

/**
 * The keyboard shortcuts of Windows Media Center, as listed in its SDK ("Keyboard Shortcuts",
 * bb189249). The player adds Ctrl+Shift+A and Ctrl+U for its audio and subtitle menus. Left out:
 * channels, guide and recording, which need live TV, and the DVD menu.
 */

/** Written like "ctrl+shift+p". */
export const combo = (e: KeyboardEvent) =>
    [
        e.ctrlKey && 'ctrl',
        e.altKey && 'alt',
        e.shiftKey && 'shift',
        e.metaKey && 'meta',
        e.key.toLowerCase(),
    ]
        .filter(Boolean)
        .join('+');

/** Opens the first library of the first of these kinds there is. */
async function library(...kinds: string[]) {
    if (!getSession() || isAsking()) {
        return;
    }

    try {
        const { Items } = await getViews();
        const view = kinds.map((k) => Items.find((v) => v.CollectionType === k)).find(Boolean);

        if (view) {
            go('library', view.Id);
        } else {
            void sound('error');
        }
    } catch {
        void sound('error');
    }
}

const music = () => player.state.item?.MediaType === 'Audio';
const back = () => player.skip(-10);
const ahead = () => player.skip(30);

function resume() {
    if (player.state.paused) {
        void playOrPause();
    }
}

function stop() {
    if (player.state.item) {
        void player.stop();
    }
}

/** With music these two change the song, otherwise they jump. */
function replay() {
    if (music()) {
        void player.prev();
    } else {
        back();
    }
}

function skip() {
    if (music()) {
        void player.next();
    } else {
        ahead();
    }
}

interface Shortcut {
    run: () => void;
    /** Goes on while the key is held. */
    repeats?: boolean;
}

const SHORTCUTS: Record<string, Shortcut> = {
    'ctrl+d': { run: askForMenu },
    'ctrl+m': { run: () => void library('music') },
    'ctrl+i': { run: () => void library('photos', 'homevideos') },
    'ctrl+e': { run: () => void library('homevideos', 'movies') },
    'ctrl+o': { run: () => void library('tvshows') },
    'ctrl+shift+t': { run: () => void library('tvshows') },
    'ctrl+p': { run: () => void playOrPause() },
    'ctrl+shift+p': { run: resume },
    'ctrl+shift+s': { run: stop },
    'ctrl+b': { run: replay },
    'ctrl+f': { run: skip },
    'ctrl+shift+b': { run: back, repeats: true },
    'ctrl+shift+f': { run: ahead, repeats: true },
    f8: { run: () => player.toggleMute() },
    f9: { run: () => player.changeVolume(-1), repeats: true },
    f10: { run: () => player.changeVolume(1), repeats: true },
    'alt+enter': { run: toggleFullscreen },
    // Only means something in the player, but should not open the page source elsewhere.
    'ctrl+u': { run: () => {} },
};

/** Handles the key if it is one of these, and keeps the browser from using it. */
export function runShortcut(e: KeyboardEvent) {
    const shortcut = SHORTCUTS[combo(e)];

    if (!shortcut) {
        return false;
    }

    e.preventDefault();

    if (!e.repeat || shortcut.repeats) {
        shortcut.run();
    }

    return true;
}
