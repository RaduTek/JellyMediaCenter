import { Levels } from '../../icons';

/** Marks the song that is playing. Its bars dance as long as there is something to hear. */
export const Equalizer = ({ moving }: { moving: boolean }) => (
    <span className={moving ? 'equalizer moving' : 'equalizer'} aria-hidden>
        <Levels />
        <span>
            <i />
            <i />
            <i />
        </span>
    </span>
);
