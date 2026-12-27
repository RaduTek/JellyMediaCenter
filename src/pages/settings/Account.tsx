import { getSession } from '../../api/session';
import { askToSignOut } from '../../lib/askToSignOut';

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
            <button className="btn wide" data-nav data-autofocus autoFocus onClick={askToSignOut}>
                Sign Out
            </button>
        </>
    );
}
