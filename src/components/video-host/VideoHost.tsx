import { useLayoutEffect, useRef } from 'react';
import { player } from '../../player/Player';

/** Hosts the shared media element; moving it between hosts would pause it, so resume after. */
export function VideoHost() {
    const host = useRef<HTMLDivElement>(null);

    useLayoutEffect(() => {
        const wasPlaying = !player.el.paused;
        host.current!.append(player.el);

        if (wasPlaying) {
            void player.el.play().catch(() => {});
        }
    }, []);

    return <div className="video-host" ref={host} />;
}
