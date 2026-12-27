import { primaryImage } from '../../api/images';
import { clock } from '../../lib/format';
import { go } from '../../lib/router';
import { usePlayer } from '../../player/usePlayer';
import { menuFor } from '../context-menu/menuFor';
import { VideoHost } from '../video-host/VideoHost';

export function Inset() {
    const s = usePlayer();
    const audio = s.item?.MediaType === 'Audio';
    const art = audio ? primaryImage(s.item!, 300) : undefined;

    return (
        <button
            className={`inset ${audio ? 'audio' : ''}`}
            data-nav
            onClick={() => go('playing')}
            onContextMenu={s.item ? menuFor(s.item, { open: () => go('playing') }) : undefined}
            aria-label={`Now playing: ${s.item?.Name}`}
        >
            <VideoHost />
            {audio && (art ? <img src={art} alt="" /> : <span className="disc" />)}
            <span className="caption">
                <b>{s.item?.Name}</b>
                {audio && <span>{s.item?.AlbumArtist}</span>}
                <span>
                    {s.error ? 'Cannot play' : clock(s.time)}
                    {s.paused && !s.error && ' paused'}
                </span>
            </span>
        </button>
    );
}
