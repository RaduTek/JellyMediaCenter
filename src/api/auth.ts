import { api, ApiError, request } from './client';
import { setSession } from './session';

interface AuthResult {
    AccessToken: string;
    User: { Id: string; Name: string };
}

/** Where a server may be found, given an address with or without protocol and port. */
function addressesFor(address: string) {
    if (/^https?:\/\//i.test(address)) {
        return [address];
    }

    const candidates = [`https://${address}`, `http://${address}`];

    if (!/:\d+/.test(address)) {
        candidates.push(`http://${address}:8096`);
    }

    return candidates;
}

/** Resolve what the user typed to a reachable server base URL. */
export async function findServer(input: string): Promise<{ server: string; name: string }> {
    const raw = input
        .trim()
        .replace(/\/+$/, '')
        .replace(/\/web(\/index\.html)?$/, '');

    if (!raw) {
        throw new Error('Enter the address of your Jellyfin server.');
    }

    const candidates = addressesFor(raw);

    for (const server of candidates) {
        try {
            const info = await request<{ ServerName?: string; Id?: string }>(
                server,
                undefined,
                '/System/Info/Public',
                { signal: AbortSignal.timeout(6000) },
            );

            if (info?.Id) {
                return { server, name: info.ServerName ?? server };
            }
        } catch {
            // try the next candidate
        }
    }

    const mixed = location.protocol === 'https:' && !raw.startsWith('https://');

    if (mixed) {
        throw new Error(
            'Could not reach that server over https. This page is served over https, ' +
                'so the browser blocks plain http servers.',
        );
    }

    throw new Error(
        'Could not reach that server. Check the address, and that Jellyfin allows this site ' +
            'under Networking > CORS hosts.',
    );
}

const finish = (server: string, serverName: string, r: AuthResult) =>
    setSession({
        server,
        serverName,
        userId: r.User.Id,
        userName: r.User.Name,
        token: r.AccessToken,
    });

export async function signIn(server: string, name: string, Username: string, Pw: string) {
    try {
        const result = await request<AuthResult>(server, undefined, '/Users/AuthenticateByName', {
            method: 'POST',
            body: { Username, Pw },
        });

        finish(server, name, result);
    } catch (e) {
        if (e instanceof ApiError && e.status === 401) {
            throw new Error('That user name or password is not right.');
        }

        throw e;
    }
}

/** Quick Connect: shows a code, resolves once it was approved on another device. */
export async function quickConnect(
    server: string,
    name: string,
    onCode: (c: string) => void,
    signal: AbortSignal,
) {
    let start: { Secret: string; Code: string };

    try {
        start = await request(server, undefined, '/QuickConnect/Initiate', {
            method: 'POST',
            signal,
        });
    } catch (e) {
        if (e instanceof ApiError) {
            throw new Error('Quick Connect is turned off on this server.');
        }

        throw e;
    }

    onCode(start.Code);

    while (!signal.aborted) {
        await new Promise((r) => setTimeout(r, 3000));

        if (signal.aborted) {
            return;
        }

        const state = await request<{ Authenticated: boolean }>(
            server,
            undefined,
            '/QuickConnect/Connect',
            {
                query: { secret: start.Secret },
                signal,
            },
        );

        if (state.Authenticated) {
            const result = await request<AuthResult>(
                server,
                undefined,
                '/Users/AuthenticateWithQuickConnect',
                { method: 'POST', body: { Secret: start.Secret } },
            );

            finish(server, name, result);

            return;
        }
    }
}

export async function signOut() {
    await api('/Sessions/Logout', { method: 'POST' }).catch(() => {});
    setSession(null);
}
