/** One choice of a RadioGroup. */
export function Radio(p: {
    label: string;
    chosen: boolean;
    first?: boolean;
    onChoose: () => void;
}) {
    return (
        <button
            className="radio"
            data-nav
            data-autofocus={p.first || undefined}
            autoFocus={p.first}
            role="radio"
            aria-checked={p.chosen}
            onClick={p.onChoose}
        >
            <i aria-hidden />
            {p.label}
        </button>
    );
}
