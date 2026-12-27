/** A glass ball that grows when it is selected, and then explains itself. */
export function SetupChoice(p: {
    id: string;
    Icon: React.FC<React.SVGProps<SVGSVGElement>>;
    title: string;
    text: string;
    /** Selected when the page opens. */
    first?: boolean;
    unavailable?: boolean;
    onChoose: (e: React.MouseEvent) => void;
}) {
    const title = `setup-${p.id}`;
    const text = `setup-${p.id}-text`;

    return (
        <div className="setup-choice">
            <button
                data-nav
                data-autofocus={p.first || undefined}
                autoFocus={p.first}
                aria-labelledby={title}
                aria-describedby={text}
                aria-disabled={p.unavailable}
                onClick={p.onChoose}
            >
                <p.Icon aria-hidden />
            </button>
            <h2 id={title}>{p.title}</h2>
            <p id={text}>{p.text}</p>
        </div>
    );
}
