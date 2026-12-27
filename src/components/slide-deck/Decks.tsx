import { useState } from 'react';
import { AlbumDeck } from './AlbumDeck';
import { VideoDeck } from './VideoDeck';

/** Shows the deck for a route, and lets it leave before it is taken away. */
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
    const Kind = kind === 'album' ? AlbumDeck : VideoDeck;

    return <Kind key={id} id={id} open={!!route} onClosed={() => setShown(null)} />;
}
