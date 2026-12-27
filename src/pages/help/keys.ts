import { Key } from './KeyTable';

/** What input/shortcuts.ts, app/useGlobalInput.ts and the screens do with the keyboard. */
export const KEYBOARD: { title: string; keys: Key[] }[] = [
    {
        title: 'Everywhere',
        keys: [
            ['Arrows', 'Move the selection'],
            ['Enter', 'Select'],
            ['Esc or Backspace', 'Back'],
            ['Home', 'Start menu'],
            ['Page Up, Page Down', 'A page of covers or list items'],
            ['Ctrl+D or Menu key', 'Menu of the selected item'],
            ['F or Alt+Enter', 'Full screen'],
        ],
    },
    {
        title: 'Playback',
        keys: [
            ['P or Ctrl+P', 'Play / pause, or play the selected music'],
            ['Ctrl+Shift+P', 'Play'],
            ['Ctrl+Shift+S', 'Stop'],
            ['Ctrl+B, Ctrl+F', 'Previous, next song; with video, back 10 s, forward 30 s'],
            ['Ctrl+Shift+B, Ctrl+Shift+F', 'Back 10 s, forward 30 s; hold to keep going'],
            ['M or F8', 'Mute'],
            ['- and +, or F9 and F10', 'Volume down, volume up'],
        ],
    },
    {
        title: 'In the player',
        keys: [
            ['Space', 'Play / pause'],
            ['Left, Right', 'Back 10 s, forward 30 s'],
            ['Enter', 'Play / pause; with music, the selected command'],
            ['Up, Down', 'Details of a video; with music, move through the commands'],
            ['Ctrl+Shift+A, Ctrl+U', 'Audio and subtitles of a video'],
        ],
    },
    {
        title: 'In a gallery',
        keys: [
            ['Letters and digits', 'Jump to the item with that name, instead of F, M and P'],
            ['Left or Right, held', 'Rush through the gallery after 10 seconds'],
        ],
    },
    {
        title: 'Libraries',
        keys: [
            ['Ctrl+M', 'Music'],
            ['Ctrl+I', 'Pictures'],
            ['Ctrl+E', 'Videos'],
            ['Ctrl+O', 'Shows'],
        ],
    },
];

/** What input/controller.ts does beyond the picture, which shows what is the same everywhere. */
export const CONTROLLER: { title: string; keys: Key[] }[] = [
    {
        title: 'Playing music',
        keys: [
            ['LB, RB', 'Previous, next song'],
            ['LT, RT or right stick', 'Rewind, fast forward; faster the further they go'],
            ['Left, right', 'Back 10 s, forward 30 s'],
            ['Up, down', 'Move through the commands'],
            ['Y', 'Song list, and back'],
        ],
    },
    {
        title: 'Watching a video',
        keys: [
            ['A', 'Play / pause'],
            ['LB, RB', 'Back 10 s, forward 30 s'],
            ['LT, RT or right stick', 'Rewind, fast forward; faster the further they go'],
            ['Left, right', 'Back 10 s, forward 30 s'],
            ['Up, down or Menu', 'Details, with audio and subtitles'],
        ],
    },
];
