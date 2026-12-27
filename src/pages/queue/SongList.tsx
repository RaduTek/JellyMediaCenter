import { useEffect, useRef } from 'react';
import { ListPage } from '../../components/list-page/ListPage';
import { Check } from '../../icons';
import { memory } from '../../lib/memory';
import { cameBack, go } from '../../lib/router';
import { player } from '../../player/Player';
import { usePlayer } from '../../player/usePlayer';
import { Songs } from './Songs';

/** Which command was used last, to return to it. */
const CHOSEN = 'queue.command';

/** After Audio.Now.Playing.Tracklist.xml. */
export function SongList() {
    const s = usePlayer();
    const commands = useRef<(HTMLButtonElement | null)[]>([]);

    useEffect(() => {
        const at = cameBack() ? (memory.get(CHOSEN) ?? 0) : 0;
        commands.current[at]?.focus({ preventScroll: true });
    }, []);

    const command = (at: number, label: string, run: () => void, on?: boolean) => (
        <button
            className="btn"
            data-nav
            aria-pressed={on}
            ref={(el) => {
                commands.current[at] = el;
            }}
            onFocus={() => memory.set(CHOSEN, at)}
            onClick={run}
        >
            {label}
            {on && <Check className="check" aria-hidden />}
        </button>
    );

    return (
        <ListPage
            title="now playing"
            commands={
                <>
                    {command(0, 'Edit List', () => go('queue', 'edit'))}
                    {command(1, 'Clear List', () => void player.stop())}
                    {command(2, 'Save As Playlist', () => go('queue', 'save'))}
                    {command(3, 'Shuffle', () => player.toggleShuffle(), s.shuffle)}
                    {command(4, 'Repeat', () => player.toggleRepeat(), s.repeat)}
                </>
            }
        >
            <Songs queue={s.queue} index={s.index} paused={s.paused} />
        </ListPage>
    );
}
