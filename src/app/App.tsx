import { useEffect } from 'react';
import { ContextMenu } from '../components/context-menu/ContextMenu';
import { useMenu } from '../components/context-menu/menu';
import { Dialog } from '../components/dialog/Dialog';
import { Inset } from '../components/inset/Inset';
import { Mosaic } from '../components/mosaic/Mosaic';
import { Overlay } from '../components/overlay/Overlay';
import { Decks } from '../components/slide-deck/Decks';
import { VolumePanel } from '../components/volume-panel/VolumePanel';
import { Defs } from '../icons';
import { useDialog } from '../lib/dialog';
import { musicBackground } from '../lib/musicBackground';
import { isOnboarding } from '../lib/onboarding';
import { baseOf, isDeck, restart, useRoute } from '../lib/router';
import { useSession } from '../lib/useSession';
import { player } from '../player/Player';
import { usePlayer } from '../player/usePlayer';
import { Backdrop } from './Backdrop';
import { Film } from './Film';
import { Onboarding } from './Onboarding';
import { Screen } from './Screen';
import { useGlobalInput } from './useGlobalInput';
import { useReturnFocus } from './useReturnFocus';
import { Waves } from './Waves';

export function App() {
    const session = useSession();
    const route = useRoute();
    const { item } = usePlayer();
    const menu = useMenu();
    const dialog = useDialog();
    useGlobalInput();
    useReturnFocus(!!session && isDeck(route));

    useEffect(() => {
        if (!session) {
            void player.stop();
        }
    }, [session]);

    // The browser can still go back to the pages that led here.
    const outdated = !!session && isOnboarding(route);

    useEffect(() => {
        if (outdated) {
            restart();
        }
    }, [outdated]);

    if (!session) {
        return <Onboarding />;
    }

    const deck = isDeck(route);
    const asking = !!dialog && !dialog.closing;
    const inMenu = !!menu && !menu.closing;
    const receded = asking || inMenu;
    const page = deck ? baseOf(route) : route;
    const start = page.length === 0;
    const full = route[0] === 'playing';
    const audio = item?.MediaType === 'Audio';
    const visualizing = full && audio && page[1] === 'visualize';
    const video = full && !audio;
    // The start menu has its own Now Playing row, and the player shows the real thing.
    const inset = item && !full && !start;

    // The list of songs has a background of its own, but not the pages that change it.
    const waves = page[0] === 'queue' && !page[1];

    const classes = [
        'app',
        inset && 'has-inset',
        (video || visualizing) && 'video',
        (menu || dialog) && 'with-front',
        receded && 'receded',
        asking && 'asking',
    ];

    /** The wall of covers belongs to music, on the player and on the start menu. */
    const mosaic = () => {
        if (!audio || deck || visualizing || musicBackground() === 'none') {
            return null;
        }

        if (full) {
            return 'playing';
        }

        return start ? 'start' : null;
    };

    const mosaicMode = mosaic();
    const film = !!item && start && !audio;
    const backdropPaused = video || visualizing || waves || film || !!mosaicMode;

    return (
        <div className={classes.filter(Boolean).join(' ')}>
            <Defs aria-hidden />
            <Backdrop paused={backdropPaused} />
            <Waves on={waves} />
            {item && start && <Film shown={!audio} />}
            <Mosaic on={mosaicMode} />
            <div className={deck ? 'base behind' : 'base'} inert={deck || receded}>
                <Screen route={page} />
                {inset && <Inset />}
            </div>
            <div inert={receded}>
                <Decks route={deck ? route : null} instantly={full} />
            </div>
            <ContextMenu />
            <Dialog />
            <Overlay asking={asking} />
            <VolumePanel />
        </div>
    );
}
