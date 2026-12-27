import { Radio } from './Radio';

export interface Choice<T extends string> {
    value: T;
    label: string;
}

/** The original's RadioGroup: moving over the choices only selects them, OK chooses one. */
export function RadioGroup<T extends string>(p: {
    label: string;
    value: T;
    choices: Choice<T>[];
    /** Its choice is selected when the page opens. */
    first?: boolean;
    onChange: (value: T) => void;
}) {
    return (
        <div role="radiogroup" aria-label={p.label}>
            {p.choices.map(({ value, label }) => (
                <Radio
                    key={value}
                    label={label}
                    chosen={value === p.value}
                    first={p.first && value === p.value}
                    onChoose={() => p.onChange(value)}
                />
            ))}
        </div>
    );
}
