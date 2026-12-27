/** What stands behind the music player, and behind the start menu while music plays. */
export type MusicBackground = 'none' | 'static' | 'moving';

const ALL: string[] = ['none', 'static', 'moving'] satisfies MusicBackground[];
const KEY = 'jmc.musicBackground';

export function musicBackground(): MusicBackground {
    const kept = localStorage.getItem(KEY);

    return kept && ALL.includes(kept) ? (kept as MusicBackground) : 'moving';
}

export const setMusicBackground = (next: MusicBackground) => localStorage.setItem(KEY, next);
