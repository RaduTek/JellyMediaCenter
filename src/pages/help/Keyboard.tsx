import { Reading } from '../../components/reading/Reading';
import { KEYBOARD } from './keys';
import { KeyTable } from './KeyTable';

export function Keyboard() {
    return (
        <Reading label="Keyboard shortcuts">
            {KEYBOARD.map((group) => (
                <KeyTable key={group.title} {...group} />
            ))}
            <p>In a normal tab, a browser may keep some of these keys to itself.</p>
        </Reading>
    );
}
