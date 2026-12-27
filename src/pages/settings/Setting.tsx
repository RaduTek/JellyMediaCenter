/** Settings that belong together, below a line and their name. */
export function Setting({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <section className="setting">
            <h3>{title}</h3>
            {children}
        </section>
    );
}
