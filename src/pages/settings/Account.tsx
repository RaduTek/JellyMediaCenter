import { getSession } from '../../api/session';
import { askToSignOut } from '../../lib/askToSignOut';
import { DemoAccount } from './DemoAccount';

export function Account() {
    const { userName, serverName, server, demo } = getSession()!;

    if (demo) {
        return <DemoAccount />;
    }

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
