import { Session } from '../../api/types';

export interface Server {
    server: string;
    name: string;
}

/** What the steps that sign in are given. */
export interface SignInStep {
    found: Server;
    onSignedIn: (session: Session) => void;
}
