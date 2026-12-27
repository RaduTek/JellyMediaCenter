import { useEffect } from 'react';
import { back, useRoute } from '../../lib/router';
import { usePlayer } from '../../player/usePlayer';
import { EditList } from './EditList';
import { SavePlaylist } from './SavePlaylist';
import { SongList } from './SongList';

/** The music that is playing and what comes after it, with a page to edit and one to save it. */
export function Queue({ part }: { part?: string }) {
    const { item } = usePlayer();
    const [page] = useRoute();
    const music = item?.MediaType === 'Audio';

    // Nothing to show once the music ends, whichever part is open. The timer waits until the page
    // itself is in place. What is open in front of it is left alone.
    useEffect(() => {
        if (music || page !== 'queue') {
            return;
        }

        const t = setTimeout(back);

        return () => clearTimeout(t);
    }, [music, part, page]);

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
