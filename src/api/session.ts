import { Session } from './types';

const SESSION_KEY = 'jmc.session';
let session: Session | null = JSON.parse(localStorage.getItem(SESSION_KEY) ?? 'null');
const sessionListeners = new Set<() => void>();

export const getSession = () => session;

export function setSession(next: Session | null) {
    session = next;

    if (next) {
        localStorage.setItem(SESSION_KEY, JSON.stringify(next));
    } else {
        localStorage.removeItem(SESSION_KEY);
    }

    sessionListeners.forEach((l) => l());
}

export function onSession(l: () => void) {
    sessionListeners.add(l);

    return () => void sessionListeners.delete(l);
}
