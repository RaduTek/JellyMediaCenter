import { signOut } from '../../api/auth';
import { getSession } from '../../api/session';

export function Account() {
    const { userName, serverName, server } = getSession()!;

    return (
        <>
            <dl className="account">
                <dt>User</dt>
                <dd>{userName}</dd>
                <dt>Server</dt>
                <dd>{serverName}</dd>
                <dt>Address</dt>
                <dd>{server}</dd>
            </dl>
            <button
                className="btn wide"
                data-nav
                data-autofocus
                autoFocus
                onClick={() => void signOut()}
            >
                Sign Out
            </button>
        </>
    );
}
