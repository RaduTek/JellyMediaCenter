/** One choice of a RadioGroup. */
export function Radio(p: { label: string; chosen: boolean; onChoose: () => void }) {
    return (
        <button
            className="radio"
            data-nav
            role="radio"
            aria-checked={p.chosen}
            onClick={p.onChoose}
        >
            <i aria-hidden />
            {p.label}
        </button>
    );
}
