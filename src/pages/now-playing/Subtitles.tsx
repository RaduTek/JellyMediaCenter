import { CSSProperties, useLayoutEffect, useRef } from 'react';
import { useSubtitleSettings } from '../../lib/subtitles';
import { usePlayer } from '../../player/usePlayer';

function Cue({ cue }: { cue: VTTCue }) {
    const text = useRef<HTMLSpanElement>(null);

    useLayoutEffect(() => {
        const el = text.current;

        if (!el) {
            return;
        }

        el.replaceChildren(cue.getCueAsHTML());
    }, [cue]);

    return (
        <p className="subtitle-line">
            <span ref={text} />
        </p>
    );
}

/**
 * External text subtitles on a layer of their own, between the video and the controls, so they
 * stay put while the seek bar or the details come and go.
 */
export function Subtitles() {
    const { cues } = usePlayer();
    const { size, style, opacity, bold } = useSubtitleSettings();

    if (cues.length === 0) {
        return null;
    }

    const vars = {
        '--subtitle-size': size / 100,
        '--subtitle-opacity': opacity / 100,
    } as CSSProperties;

    const classes = ['subtitles', style, bold && 'bold'].filter(Boolean).join(' ');

    return (
        <div className={classes} style={vars} aria-live="off">
            {cues.map((cue, index) => (
                <Cue key={`${cue.startTime}-${cue.endTime}-${index}`} cue={cue} />
            ))}
        </div>
    );
}
