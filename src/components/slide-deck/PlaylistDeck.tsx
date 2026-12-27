import { getPlaylistItems } from '../../api/library';
import { TracksDeck } from './TracksDeck';
import { Showing } from './types';

export function PlaylistDeck(props: { id: string } & Showing) {
    return <TracksDeck {...props} kind="playlist" load={getPlaylistItems} />;
}
