import { VideoHost } from '../components/video-host/VideoHost';

/**
 * What is being watched, going on behind the start menu, with the glow of the menu over it. Music
 * is hosted here as well but not shown: it has the wall of covers.
 */
export function Film({ shown }: { shown: boolean }) {
    return (
        <div className={shown ? 'film shown' : 'film'} aria-hidden>
            <VideoHost />
            <i />
        </div>
    );
}
