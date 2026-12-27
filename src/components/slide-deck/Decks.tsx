import { useState } from 'react';
import { AlbumDeck } from './AlbumDeck';
import { PlaylistDeck } from './PlaylistDeck';
import { SongDeck } from './SongDeck';
import { VideoDeck } from './VideoDeck';

const KINDS: Record<string, typeof AlbumDeck> = {
    album: AlbumDeck,
    playlist: PlaylistDeck,
    song: SongDeck,
};

/**
 * Shows the deck for a route, and lets it leave before it is taken away. One that is replaced by
 * another is gone at once; the other arrives as usual, also on the way back.
 */
export function Decks({ route, instantly }: { route: string[] | null; instantly: boolean }) {
    const [shown, setShown] = useState(route);

    const changed = route ? route !== shown : instantly && shown;

    if (changed) {
        setShown(route);
    }

    if (!shown) {
        return null;
    }

    const [kind, id] = shown;
    const Kind = KINDS[kind] ?? VideoDeck;

    return <Kind key={id} id={id} open={!!route} onClosed={() => setShown(null)} />;
}
