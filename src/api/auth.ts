import { restart } from '../lib/router';
import { wait } from '../lib/wait';
import { ApiError } from './ApiError';
import { api, request } from './client';
import { setSession } from './session';
import { Session } from './types';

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

const sessionOf = (server: string, serverName: string, r: AuthResult): Session => ({
    server,
    serverName,
    userId: r.User.Id,
    userName: r.User.Name,
    token: r.AccessToken,
});

/** The session is not in use until it is given to setSession. */
export async function signIn(server: string, name: string, Username: string, Pw: string) {
    try {
        const result = await request<AuthResult>(server, undefined, '/Users/AuthenticateByName', {
            method: 'POST',
            body: { Username, Pw },
        });

        return sessionOf(server, name, result);
    } catch (e) {
        if (e instanceof ApiError && e.status === 401) {
            throw new Error('That user name or password is not right.');
        }

        throw e;
    }
}

async function newCode(server: string, signal: AbortSignal) {
    try {
        return await request<{ Secret: string; Code: string }>(
            server,
            undefined,
            '/QuickConnect/Initiate',
            { method: 'POST', signal },
        );
    } catch (e) {
        if (e instanceof ApiError) {
            throw new Error('Quick Connect is turned off on this server.');
        }

        throw e;
    }
}

/** Whether a code was approved, or is no longer known to the server. */
async function stateOf(secret: string, server: string, signal: AbortSignal) {
    try {
        const { Authenticated } = await request<{ Authenticated: boolean }>(
            server,
            undefined,
            '/QuickConnect/Connect',
            { query: { secret }, signal },
        );

        return Authenticated ? 'approved' : 'waiting';
    } catch (e) {
        if (e instanceof ApiError && e.status === 404) {
            return 'expired';
        }

        if (e instanceof ApiError || signal.aborted) {
            throw e;
        }

        // The network was gone for a moment, as on a phone that was asleep.
        return 'waiting';
    }
}

/** How often the server is asked about a code, in milliseconds. */
const POLL = 3000;

/**
 * Quick Connect: tells a code, and resolves to a session once it was approved on another device. A
 * code that expires is followed by another one. Rejects when "signal" is aborted.
 */
export async function quickConnect(
    server: string,
    name: string,
    onCode: (code: string) => void,
    signal: AbortSignal,
) {
    let { Secret, Code } = await newCode(server, signal);
    onCode(Code);

    while (true) {
        await wait(POLL);
        signal.throwIfAborted();
        const state = await stateOf(Secret, server, signal);

        if (state === 'approved') {
            break;
        }

        if (state === 'expired') {
            ({ Secret, Code } = await newCode(server, signal));
            onCode(Code);
        }
    }

    const result = await request<AuthResult>(
        server,
        undefined,
        '/Users/AuthenticateWithQuickConnect',
        { method: 'POST', body: { Secret }, signal },
    );

    return sessionOf(server, name, result);
}

/** Leads to the welcome page, as if the app was opened for the first time. */
export async function signOut() {
    await api('/Sessions/Logout', { method: 'POST' }).catch(() => {});
    restart();
    setSession(null);
}
