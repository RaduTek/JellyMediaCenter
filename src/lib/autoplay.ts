/** The start of a WAV file. What follows is silence, a hundredth of a second of it. */
const HEADER = 'UklGRnUAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YVEAAACA';
const SILENCE = `data:audio/wav;base64,${HEADER}${'gICA'.repeat(26)}gIA=`;

async function check() {
    try {
        await new Audio(SILENCE).play();
    } catch (error) {
        // Any other error says nothing about what is allowed.
        return !(error instanceof DOMException && error.name === 'NotAllowedError');
    }

    return true;
}

let result: Promise<boolean> | null = null;

/**
 * Whether the browser lets this page make sound before its first key press or click. That can only
 * be found out before there was one, so the first answer is kept: the opening of the app asks.
 */
export function autoplayAllowed() {
    result ??= check();

    return result;
}
