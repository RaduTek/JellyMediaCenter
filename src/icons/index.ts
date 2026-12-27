/**
 * Media Center artwork redrawn as SVG, traced from the ehres originals at their native pixel grid.
 * Many icons use the gradients in defs.svg, which App mounts once for the whole page.
 */
import Defs from './defs.svg?react';
import BallsBack from './svg/balls/back.svg?react';
import BallsFullScreen from './svg/balls/full-screen.svg?react';
import BallsOrb from './svg/balls/orb.svg?react';
import BallsPause from './svg/balls/pause.svg?react';
import BallsPlay from './svg/balls/play.svg?react';
import BallsWatched from './svg/balls/watched.svg?react';
import DeckAdd from './svg/deck/add.svg?react';
import DeckNext from './svg/deck/next.svg?react';
import DeckPlay from './svg/deck/play.svg?react';
import DeckPrevious from './svg/deck/previous.svg?react';
import DeckRestart from './svg/deck/restart.svg?react';
import HelpController from './svg/help/controller.svg?react';
import LibraryContinue from './svg/library/continue.svg?react';
import LibraryPlay from './svg/library/play.svg?react';
import LibrarySearch from './svg/library/search.svg?react';
import ListDown from './svg/list/down.svg?react';
import ListLess from './svg/list/scroll-up.svg?react';
import ListMore from './svg/list/scroll-down.svg?react';
import ListRemove from './svg/list/remove.svg?react';
import ListUp from './svg/list/up.svg?react';
import PlayerCheck from './svg/player/check.svg?react';
import PlayerLevels from './svg/player/levels.svg?react';
import PlayerMuted from './svg/player/muted.svg?react';
import PlayerNote from './svg/player/note.svg?react';
import PlayerPause from './svg/player/pause.svg?react';
import PlayerPlay from './svg/player/play.svg?react';
import SetupConnect from './svg/setup/connect.svg?react';
import SetupDemo from './svg/setup/demo.svg?react';
import SpinnerMinus from './svg/spinner/minus.svg?react';
import SpinnerPlus from './svg/spinner/plus.svg?react';
import StartDisc from './svg/start/disc.svg?react';
import StartExtras from './svg/start/extras.svg?react';
import StartHelp from './svg/start/help.svg?react';
import StartHelpLarge from './svg/start/help-large.svg?react';
import StartMediaonly from './svg/start/mediaonly.svg?react';
import StartMovies from './svg/start/movies.svg?react';
import StartMusic from './svg/start/music.svg?react';
import StartPictures from './svg/start/pictures.svg?react';
import StartPower from './svg/start/power.svg?react';
import StartPowerLarge from './svg/start/power-large.svg?react';
import StartSearch from './svg/start/search.svg?react';
import StartSettings from './svg/start/settings.svg?react';
import StartSettingsLarge from './svg/start/settings-large.svg?react';
import StartShelf from './svg/start/shelf.svg?react';
import StartStar from './svg/start/star.svg?react';
import StartTileGlass from './svg/start/tile-glass.svg?react';
import StartTv from './svg/start/tv.svg?react';
import StartVideos from './svg/start/videos.svg?react';
import StateAdd from './svg/state/add.svg?react';
import StateForward from './svg/state/forward.svg?react';
import StateNext from './svg/state/next.svg?react';
import StatePause from './svg/state/pause.svg?react';
import StatePlay from './svg/state/play.svg?react';
import StatePrevious from './svg/state/previous.svg?react';
import StateRewind from './svg/state/rewind.svg?react';
import TransportForward from './svg/transport/forward.svg?react';
import TransportInfo from './svg/transport/info.svg?react';
import TransportMaximize from './svg/transport/maximize.svg?react';
import TransportMinus from './svg/transport/minus.svg?react';
import TransportMuted from './svg/transport/muted.svg?react';
import TransportNext from './svg/transport/next.svg?react';
import TransportPlus from './svg/transport/plus.svg?react';
import TransportPrevious from './svg/transport/previous.svg?react';
import TransportRestore from './svg/transport/restore.svg?react';
import TransportRewind from './svg/transport/rewind.svg?react';
import TransportSound from './svg/transport/sound.svg?react';
import TransportStop from './svg/transport/stop.svg?react';

export { Defs };

/** A game controller, with what its buttons do. */
export { HelpController as ControllerMap };

/** Round buttons. */
export {
    BallsBack as BackBall,
    BallsFullScreen as FullScreenBall,
    BallsOrb as Orb,
    BallsPause as PauseBall,
    BallsPlay as PlayBall,
};

/** Marks a cover as watched. */
export { BallsWatched as WatchedBall };

/** The player and its preview. Note stands in for a missing cover. */
export {
    PlayerCheck as Check,
    PlayerLevels as Levels,
    PlayerMuted as Muted,
    PlayerNote as Note,
    PlayerPause as SeekPause,
    PlayerPlay as SeekPlay,
};

/** What playback is doing, in the corner of its picture. */
export const STATE = {
    add: StateAdd,
    forward: StateForward,
    next: StateNext,
    pause: StatePause,
    play: StatePlay,
    previous: StatePrevious,
    rewind: StateRewind,
} as const;

/** Transport glyphs on the original 38 x 31 grid, centred on 19,15.5. */
export const TRANSPORT = {
    forward: TransportForward,
    info: TransportInfo,
    maximize: TransportMaximize,
    minus: TransportMinus,
    muted: TransportMuted,
    next: TransportNext,
    plus: TransportPlus,
    previous: TransportPrevious,
    restore: TransportRestore,
    rewind: TransportRewind,
    sound: TransportSound,
    stop: TransportStop,
} as const;

/** The large glass balls one chooses from when nobody is signed in. */
export const SETUP = { connect: SetupConnect, demo: SetupDemo } as const;

/** Buttons that change a value in the settings. */
export const SPINNER = { minus: SpinnerMinus, plus: SpinnerPlus } as const;

/** Buttons that change a list, and the arrows that scroll it. */
export const LIST = {
    down: ListDown,
    remove: ListRemove,
    scrollDown: ListMore,
    scrollUp: ListLess,
    up: ListUp,
} as const;

/** Commands on a slide deck, and the arrows that turn its slides. */
export const DECK = {
    add: DeckAdd,
    next: DeckNext,
    play: DeckPlay,
    previous: DeckPrevious,
    restart: DeckRestart,
} as const;

/** Actions above the tabs of a library. */
export const LIBRARY = {
    continue: LibraryContinue,
    play: LibraryPlay,
    search: LibrarySearch,
} as const;

/**
 * Unselected actions of the start menu, on their original 162 x 91 canvas. Grids fade out to the
 * right.
 */
export const START = {
    disc: StartDisc,
    extras: StartExtras,
    help: StartHelp,
    mediaonly: StartMediaonly,
    movies: StartMovies,
    music: StartMusic,
    pictures: StartPictures,
    power: StartPower,
    search: StartSearch,
    settings: StartSettings,
    shelf: StartShelf,
    star: StartStar,
    tv: StartTv,
    videos: StartVideos,
} as const;

export type StartIcon = keyof typeof START;

/**
 * Selected artwork of the start menu that is plain enough to draw instead of using a bitmap, and
 * the glass over it.
 */
export {
    StartHelpLarge as HelpLarge,
    StartPowerLarge as PowerLarge,
    StartSettingsLarge as SettingsLarge,
    StartTileGlass as TileGlass,
};
