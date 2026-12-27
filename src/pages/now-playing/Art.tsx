import { primaryImage } from '../../api/images';
import { Item } from '../../api/types';
import { Note } from '../../icons';

/** The picture of one song; "place" is how many covers it stands from the middle. */
export function Art({ song, place }: { song: Item; place: number }) {
    const art = primaryImage(song, 720);

    return (
        <div className="np-art" style={{ left: `${place * 100}%` }} aria-hidden={place !== 0}>
            {art ? (
                <img src={art} alt="" draggable={false} />
            ) : (
                <Note className="np-note" aria-hidden />
            )}
        </div>
    );
}
