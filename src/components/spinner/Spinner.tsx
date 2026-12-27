import { useState } from 'react';
import { SPINNER } from '../../icons';
import { moveFocus } from '../../input/focus';
import { clamp } from '../../lib/math';

/** The original's HorzSpinner: a value to type over, with buttons that change it in steps. */
export function Spinner(p: {
    label: string;
    value: number;
    min: number;
    max: number;
    step: number;
    /** Stands behind the number. */
    unit?: string;
    onChange: (value: number) => void;
}) {
    const { value, min, max, step, unit = '' } = p;
    /** What is being typed, until it is accepted. */
    const [draft, setDraft] = useState<string | null>(null);

    const accept = () => {
        const typed = parseInt(draft ?? '', 10);
        setDraft(null);

        if (!Number.isNaN(typed)) {
            p.onChange(clamp(typed, min, max));
        }
    };

    /** To the next whole step, also from a typed value in between. */
    const change = (by: 1 | -1) => {
        const steps = by > 0 ? Math.floor(value / step) : Math.ceil(value / step);
        p.onChange(clamp((steps + by) * step, min, max));
    };

    const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        const { selectionStart, selectionEnd, value: text } = e.currentTarget;

        if (e.key === 'Enter') {
            accept();
        } else if (e.key === 'ArrowRight' && selectionEnd === text.length) {
            moveFocus('right');
        } else if (e.key === 'ArrowLeft' && selectionStart === 0) {
            moveFocus('left');
        } else {
            return;
        }

        e.preventDefault();
    };

    // Not "disabled" at the ends, because that would take the focus away.
    const button = (by: 1 | -1) => {
        const Icon = by > 0 ? SPINNER.plus : SPINNER.minus;
        const end = by > 0 ? value >= max : value <= min;

        return (
            <button
                className="glass-key"
                data-nav
                aria-label={`${p.label}: ${by > 0 ? 'more' : 'less'}`}
                aria-disabled={end}
                onClick={() => change(by)}
            >
                <Icon aria-hidden />
            </button>
        );
    };

    return (
        <div className="spinner" role="group" aria-label={p.label}>
            <input
                data-nav
                inputMode="numeric"
                aria-label={p.label}
                value={draft ?? `${value}${unit}`}
                onChange={(e) => setDraft(e.target.value)}
                onFocus={(e) => e.currentTarget.select()}
                onBlur={accept}
                onKeyDown={onKeyDown}
            />
            {button(-1)}
            {button(1)}
        </div>
    );
}
