import { primaryImage } from '../../api/images';
import { facts } from '../../lib/format';
import { go } from '../../lib/router';
import { usePlayer } from '../../player/usePlayer';
import { menuFor } from '../context-menu/menuFor';
import { VideoHost } from '../video-host/VideoHost';

const open = () => go('playing');

/**
 * What is playing, in the corner of every page. Selecting it brings it forward with its name beside
 * it, while the page steps back.
 */
export function Inset() {
    const s = usePlayer();
    const { item } = s;

    if (!item) {
        return null;
    }

    const audio = item.MediaType === 'Audio';
    const art = audio ? primaryImage(item, 300) : undefined;
    const [about] = facts(item);

    let state = '';

    if (s.error) {
        state = 'Cannot play';
    } else if (s.paused) {
        state = 'Paused';
    }

    return (
        <button
            className={audio ? 'inset audio' : 'inset'}
            data-nav
            onClick={open}
            onContextMenu={menuFor(item, { open })}
            aria-label={`Now playing: ${item.Name}`}
        >
            <span className="inset-picture">
                <VideoHost />
                {audio && (art ? <img src={art} alt="" /> : <span className="disc" />)}
            </span>
            <span className="inset-text">
                <b>{item.Name}</b>
                {about && <span>{about}</span>}
                {state && <span>{state}</span>}
            </span>
        </button>
    );
}
