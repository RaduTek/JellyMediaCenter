import { useEffect, useRef } from 'react';
import { VideoHost } from '../../components/video-host/VideoHost';
import { back, cameBack } from '../../lib/router';
import { player } from '../../player/Player';
import { usePlayer } from '../../player/usePlayer';
import { Music } from './Music';
import { useTapToHide } from './useTapToHide';
import { Visualize } from './Visualize';
import { Watching } from './Watching';

export function NowPlaying({ mode }: { mode?: string }) {
    const { item } = usePlayer();
    const tap = useTapToHide({});
    // Kept after playback ends, so the screen does not change while it is being left.
    const last = useRef(item);

    if (item) {
        last.current = item;
    }

    // Leave when playback ends, but not while the first item is still being fetched. Nothing is on
    // its way when this page was returned to.
    useEffect(() => {
        if (item) {
            return;
        }

        const wait = last.current || cameBack() ? 0 : 4000;

        const t = setTimeout(() => {
            if (!player.state.item) {
                back();
            }
        }, wait);

        return () => clearTimeout(t);
    }, [item]);

    if (last.current?.MediaType !== 'Audio') {
        return <Watching />;
    }

    const visualizing = mode === 'visualize';

    return (
        <main className={visualizing ? 'screen playing viz' : 'screen playing audio'} {...tap}>
            <div className="stage">
                <VideoHost />
            </div>
            {visualizing ? <Visualize item={last.current} /> : <Music item={last.current} />}
        </main>
    );
}
