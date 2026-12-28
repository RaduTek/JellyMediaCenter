import { primaryImage } from '../api/images';
import { getSession } from '../api/session';
import { Item } from '../api/types';
import { episodeCode } from '../lib/format';
import { clamp } from '../lib/math';
import { player } from './Player';
import { playOrPause } from './actions';

function setAction(
    session: MediaSession,
    action: MediaSessionAction,
    handler: MediaSessionActionHandler | null,
) {
    try {
        session.setActionHandler(action, handler);
    } catch {
        // Not every browser supports every action.
    }
}

function metadataOf(item: Item): MediaMetadata {
    const artist = item.AlbumArtist ?? item.SeriesName ?? '';
    const album = item.Album ?? (item.Type === 'Episode' ? episodeCode(item) : '');
    const src = getSession() ? primaryImage(item, 512) : undefined;
    const artwork: MediaImage[] = src ? [{ src }] : [];

    return new MediaMetadata({
        title: item.Name,
        artist,
        album,
        artwork,
    });
}

/** Exposes what is playing and wires the browser's hardware media keys via Media Session. */
export function watchMediaSession() {
    if (!('mediaSession' in navigator)) {
        return;
    }

    const session = navigator.mediaSession;
    let lastItem: Item | null = null;
    let lastCanNext: boolean | null = null;
    let lastCanPrev: boolean | null = null;
    let lastCanSeek: boolean | null = null;
    let lastDuration = 0;
    let lastPaused: boolean | null = null;

    setAction(session, 'play', () => {
        if (player.state.item) {
            if (player.state.paused) {
                player.toggle();
            }
        } else {
            void playOrPause();
        }
    });

    setAction(session, 'pause', () => {
        if (player.state.item && !player.state.paused) {
            player.toggle();
        }
    });

    setAction(session, 'stop', () => {
        void player.stop();
    });

    const syncPosition = () => {
        const { item, duration, time } = player.state;

        if (!item || !duration || !Number.isFinite(duration)) {
            try {
                session.setPositionState();
            } catch {
                // Clearing position state is not supported everywhere.
            }

            return;
        }

        try {
            session.setPositionState({
                duration,
                playbackRate: player.el.playbackRate || 1,
                position: clamp(time, 0, duration),
            });
        } catch {
            // Some browsers reject position updates while media is loading.
        }
    };

    const seekBackward: MediaSessionActionHandler = (details) => {
        player.skip(-(details.seekOffset ?? 10));
    };

    const seekForward: MediaSessionActionHandler = (details) => {
        player.skip(details.seekOffset ?? 30);
    };

    const seekTo: MediaSessionActionHandler = (details) => {
        if (details.seekTime !== undefined) {
            player.seek(details.seekTime);
        }
    };

    const sync = () => {
        const { item, paused, duration, source } = player.state;
        const itemChanged = item !== lastItem;

        if (itemChanged) {
            lastItem = item;
            session.metadata = item ? metadataOf(item) : null;
        }

        if (!item) {
            session.playbackState = 'none';
        } else if (paused) {
            session.playbackState = 'paused';
        } else {
            session.playbackState = 'playing';
        }

        const canPrev = !!item;
        const canNext = !!item && player.hasNext();
        const canSeek = !!source;

        if (canPrev !== lastCanPrev) {
            lastCanPrev = canPrev;
            setAction(session, 'previoustrack', canPrev ? () => void player.prev() : null);
        }

        if (canNext !== lastCanNext) {
            lastCanNext = canNext;
            setAction(session, 'nexttrack', canNext ? () => void player.next() : null);
        }

        if (canSeek !== lastCanSeek) {
            lastCanSeek = canSeek;
            setAction(session, 'seekbackward', canSeek ? seekBackward : null);
            setAction(session, 'seekforward', canSeek ? seekForward : null);
            setAction(session, 'seekto', canSeek ? seekTo : null);
        }

        if (itemChanged || duration !== lastDuration || paused !== lastPaused) {
            lastDuration = duration;
            lastPaused = paused;
            syncPosition();
        }
    };

    player.subscribe(sync);
    player.el.addEventListener('seeked', syncPosition);
    player.el.addEventListener('ratechange', syncPosition);
    sync();
}
