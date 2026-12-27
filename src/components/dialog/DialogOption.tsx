import { useState } from 'react';
import { Option } from '../../lib/dialog';
import { CheckBox } from '../check-box/CheckBox';

/** The original's DialogCheckbox. */
export function DialogOption({ label, onChange }: Option) {
    const [on, setOn] = useState(false);

    const change = (next: boolean) => {
        setOn(next);
        onChange(next);
    };

    return <CheckBox label={label} on={on} onChange={change} />;
}
