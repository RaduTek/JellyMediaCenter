import { useEffect, useRef } from 'react';
import { VideoHost } from '../../components/video-host/VideoHost';
import { back } from '../../lib/router';
import { player } from '../../player/Player';
import { usePlayer } from '../../player/usePlayer';
import { Music } from './Music';
import { Watching } from './Watching';

export function NowPlaying() {
    const { item } = usePlayer();
    // Kept after playback ends, so the screen does not change while it is being left.
    const last = useRef(item);

    if (item) {
        last.current = item;
    }

    // Leave when playback ends, but not while the first item is still being fetched.
    useEffect(() => {
        if (item) {
            return;
        }

        if (last.current) {
            back();

            return;
        }

        const t = setTimeout(() => {
            if (!player.state.item) {
                back();
            }
        }, 4000);

        return () => clearTimeout(t);
    }, [item]);

    if (last.current?.MediaType !== 'Audio') {
        return <Watching />;
    }

    return (
        <main className="screen playing audio">
            <div className="stage">
                <VideoHost />
            </div>
            <Music item={last.current} />
        </main>
    );
}
