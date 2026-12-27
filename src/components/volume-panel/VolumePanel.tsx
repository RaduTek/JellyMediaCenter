import { useEffect, useState } from 'react';
import { Muted } from '../../icons';
import { useFlag } from '../../lib/flag';
import { usePlayer } from '../../player/usePlayer';
import { builtInVolume, levelOf, LOUDEST } from '../../player/volume';

/** How long it stays after the last change. */
const STAY = 2500;

/** Shows the volume in the top right corner for a moment, whenever it is changed. */
export function VolumePanel() {
    const { volume, muted, volumeActs } = usePlayer();
    const used = useFlag(builtInVolume);
    const [shown, setShown] = useState(false);

    useEffect(() => {
        if (!volumeActs) {
            return;
        }

        setShown(true);
        const timer = setTimeout(() => setShown(false), STAY);

        return () => clearTimeout(timer);
    }, [volumeActs]);

    if (!used) {
        return null;
    }

    const level = levelOf(volume);

    return (
        <div className={shown ? 'volume-panel shown' : 'volume-panel'} aria-hidden={!shown}>
            <div className="volume-face" role="status">
                {muted ? <Muted aria-label="Muted" /> : <b>{level}</b>}
            </div>
            <div className="volume-bar">
                <i style={{ width: `${(level / LOUDEST) * 100}%` }} />
            </div>
        </div>
    );
}
