import { useEffect, useRef } from 'react';
import { player } from '../../player/Player';

/** A second, small picture of the shared media element, which can only be in one place itself. */
export function VideoCopy() {
    const canvas = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const { el } = player;
        const copy = canvas.current!;
        const context = copy.getContext('2d')!;
        let request = 0;

        const draw = () => {
            if (!el.videoWidth || el.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
                return;
            }

            // No more pixels than are seen, in the shape of the film.
            const seen = copy.clientWidth * devicePixelRatio;
            const width = Math.max(1, Math.round(Math.min(el.videoWidth, seen)));
            const height = Math.max(1, Math.round((width * el.videoHeight) / el.videoWidth));

            // Setting the size clears the picture, even when it stays the same.
            if (copy.width !== width || copy.height !== height) {
                copy.width = width;
                copy.height = height;
            }

            context.drawImage(el, 0, 0, width, height);
        };

        const follow = () => {
            draw();
            request = el.requestVideoFrameCallback(follow);
        };

        // Draws right away: while paused there may be no next frame.
        follow();
        // Skipping while paused does not always report its new frame.
        el.addEventListener('seeked', draw);

        return () => {
            el.cancelVideoFrameCallback(request);
            el.removeEventListener('seeked', draw);
        };
    }, []);

    return <canvas className="video-copy" ref={canvas} />;
}
