import { Check } from '../../icons';

/** The original's CheckBox: something that is on or off. */
export function CheckBox(p: {
    label: string;
    on: boolean;
    /** Selected when the page opens. */
    first?: boolean;
    onChange: (on: boolean) => void;
}) {
    return (
        <button
            className="check-box"
            data-nav
            data-autofocus={p.first || undefined}
            autoFocus={p.first}
            role="checkbox"
            aria-checked={p.on}
            onClick={() => p.onChange(!p.on)}
        >
            <i aria-hidden>{p.on && <Check />}</i>
            {p.label}
        </button>
    );
}
