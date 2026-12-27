/** What is pressed, and what that does. */
export type Key = [key: string, action: string];

interface Props {
    title: string;
    keys: Key[];
}

/** Keys or buttons that belong together, with what they do. */
export function KeyTable({ title, keys }: Props) {
    return (
        <>
            <h3>{title}</h3>
            <dl className="key-table">
                {keys.map(([key, action]) => (
                    <div key={key}>
                        <dt>{key}</dt>
                        <dd>{action}</dd>
                    </div>
                ))}
            </dl>
        </>
    );
}
