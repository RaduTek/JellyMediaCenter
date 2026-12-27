import { albumTracks } from '../../player/actions';
import { TracksDeck } from './TracksDeck';
import { Showing } from './types';

export function AlbumDeck(props: { id: string } & Showing) {
    return <TracksDeck {...props} kind="album" load={albumTracks} />;
}
