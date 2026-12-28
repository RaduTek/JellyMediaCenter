/**
 * The idle light that runs along the edges and corners of the selected frame: five hotspots sliding
 * along the four sides and three soft glows outside the corners, on WMC's six-second loop
 * (SelectorFocusLoop and StartFocusLoop).
 */
export function FocusLoop({ variant = 'selector' }: { variant?: 'selector' | 'start' }) {
    const className = variant === 'start' ? 'focus-loop start' : 'focus-loop';

    return (
        <span className={className} aria-hidden>
            <i className="fl-glow-tl" />
            <i className="fl-glow-tr" />
            <i className="fl-glow-bl" />
            <i className="fl-tl" />
            <i className="fl-tr" />
            <i className="fl-b" />
            <i className="fl-l" />
            <i className="fl-r" />
        </span>
    );
}
