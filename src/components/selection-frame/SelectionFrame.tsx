import { FocusLoop } from '../focus-loop/FocusLoop';

/**
 * The glowing WMC selection frame (outer white rim, dark navy inner border, subtle gloss, and
 * animated edge shine), shared by gallery covers and the Now Playing preview.
 */
export function SelectionFrame({ active = true }: { active?: boolean }) {
    return (
        <span className="selection-frame" aria-hidden>
            {active && <FocusLoop />}
        </span>
    );
}
