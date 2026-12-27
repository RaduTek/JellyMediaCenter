import { useRef } from 'react';
import { STATE } from '../../icons';
import { Sign, useSign } from '../../player/feedback';

/** The sign in the corner of what is playing. It fades out once it has been seen. */
export function PlayState() {
    const sign = useSign();
    /** Stays the same while it fades. */
    const last = useRef<Sign>('play');

    if (sign) {
        last.current = sign;
    }

    const Icon = STATE[last.current];

    return (
        <span className={sign ? 'play-state on' : 'play-state'} aria-hidden>
            {last.current === 'add' && <i />}
            {/* A new element for every sign, so that each one pops up. */}
            <Icon key={last.current} />
        </span>
    );
}
