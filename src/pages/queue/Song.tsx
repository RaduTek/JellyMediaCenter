import { memo } from 'react';
import { TICKS } from '../../api/constants';
import { Item } from '../../api/types';
import { menuFor } from '../../components/context-menu/menuFor';
import { clock } from '../../lib/format';
import { go } from '../../lib/router';
import { player } from '../../player/Player';
import { Equalizer } from './Equalizer';

interface Props {
    song: Item;
    at: number;
    playing: boolean;
    /** Not while paused. */
    moving: boolean;
}

export const Song = memo(function Song({ song, at, playing, moving }: Props) {
    /** The song that can be heard already leads to the player instead. */
    const play = () => {
        if (!playing || player.state.ended) {
            void player.jump(at);
        } else if (moving) {
            go('playing');
        } else {
            player.toggle();
        }
    };

    return (
        <div className="list-row">
            <button
                className="btn wide"
                data-nav
                data-current={playing || undefined}
                aria-current={playing || undefined}
                onClick={play}
                onContextMenu={menuFor(song, { open: play })}
            >
                <span>{song.Name}</span>
                <time>{clock((song.RunTimeTicks ?? 0) / TICKS)}</time>
            </button>
            {playing && <Equalizer moving={moving} />}
        </div>
    );
});
