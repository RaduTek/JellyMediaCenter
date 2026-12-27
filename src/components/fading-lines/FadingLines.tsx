import { useLayoutEffect, useRef, useState } from 'react';

/** Text of up to so many lines. If there is more of it, the last one of them fades out. */
export function FadingLines({ lines, children }: { lines: number; children: string }) {
    const box = useRef<HTMLSpanElement>(null);
    const text = useRef<HTMLSpanElement>(null);
    const [cut, setCut] = useState(false);

    // Also when its font arrives or the window is resized.
    useLayoutEffect(() => {
        const measure = () => {
            setCut(text.current!.offsetHeight > box.current!.offsetHeight + 1);
        };

        const watch = new ResizeObserver(measure);
        watch.observe(text.current!);
        measure();

        return () => watch.disconnect();
    }, []);

    const style = { '--lines': lines } as React.CSSProperties;

    return (
        <span className="fading-lines" ref={box} data-cut={cut || undefined} style={style}>
            <span ref={text}>{children}</span>
        </span>
    );
}
