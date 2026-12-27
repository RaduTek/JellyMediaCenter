import { useEffect } from 'react';
import { back } from '../../lib/router';
import { usePlayer } from '../../player/usePlayer';
import { EditList } from './EditList';
import { SavePlaylist } from './SavePlaylist';
import { SongList } from './SongList';

/** The music that is playing and what comes after it, with a page to edit and one to save it. */
export function Queue({ part }: { part?: string }) {
    const { item } = usePlayer();
    const music = item?.MediaType === 'Audio';

    // Nothing to show once the music ends, whichever part is open. The timer waits until the page
    // itself is in place.
    useEffect(() => {
        if (music) {
            return;
        }

        const t = setTimeout(back);

        return () => clearTimeout(t);
    }, [music, part]);

    if (!music) {
        return <main className="screen" />;
    }

    switch (part) {
        case 'edit':
            return <EditList />;
        case 'save':
            return <SavePlaylist />;
        default:
            return <SongList />;
    }
}
