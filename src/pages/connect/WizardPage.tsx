interface Props {
    /** The large digit behind the page. */
    step: number;
    title: string;
    children: React.ReactNode;
    /** The buttons at the bottom, from left to right. */
    commands: React.ReactNode;
    onSubmit?: () => void;
}

/** One page of the wizard: the part that changes from step to step. */
export function WizardPage({ step, title, children, commands, onSubmit }: Props) {
    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        onSubmit?.();
    };

    return (
        <form className="wizard-page" onSubmit={submit} noValidate>
            <span className="wizard-step" aria-hidden>
                {step}
            </span>
            <h2>{title}</h2>
            <div className="wizard-content">{children}</div>
            <nav>{commands}</nav>
        </form>
    );
}
