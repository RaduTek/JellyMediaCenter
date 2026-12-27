import { ApiError } from './ApiError';
import { VERSION } from './constants';
import { getSession, setSession } from './session';
import { Query } from './types';

/** Minimal Jellyfin client: plain fetch, so everything goes through ordinary CORS requests. */

function deviceId() {
    let id = localStorage.getItem('jmc.device');

    if (!id) {
        // crypto.randomUUID only exists on https pages; this app is often served over plain http.
        id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
            b.toString(16).padStart(2, '0'),
        ).join('');

        localStorage.setItem('jmc.device', id);
    }

    return id;
}

function browserName() {
    const ua = navigator.userAgent;

    return (
        ['Edg', 'Firefox', 'Chrome', 'Safari']
            .find((n) => ua.includes(n))
            ?.replace('Edg', 'Edge') ?? 'Browser'
    );
}

function authHeader(token?: string) {
    const parts = [
        `Client="Jelly Media Center"`,
        `Device="${browserName()}"`,
        `DeviceId="${deviceId()}"`,
        `Version="${VERSION}"`,
    ];

    if (token) {
        parts.push(`Token="${token}"`);
    }

    return `MediaBrowser ${parts.join(', ')}`;
}

interface Options {
    method?: string;
    query?: Query;
    body?: unknown;
    keepalive?: boolean;
    signal?: AbortSignal;
}

export async function request<T>(
    server: string,
    token: string | undefined,
    path: string,
    o: Options = {},
): Promise<T> {
    const url = new URL(server + path);

    for (const [k, v] of Object.entries(o.query ?? {})) {
        if (v !== undefined) {
            url.searchParams.set(k, String(v));
        }
    }

    const headers: Record<string, string> = { Authorization: authHeader(token) };

    if (o.body !== undefined) {
        headers['Content-Type'] = 'application/json';
    }

    const res = await fetch(url, {
        method: o.method ?? 'GET',
        headers,
        body: o.body === undefined ? undefined : JSON.stringify(o.body),
        keepalive: o.keepalive,
        signal: o.signal,
    });

    if (!res.ok) {
        throw new ApiError(res.status, `The server answered ${res.status} for ${path}`);
    }

    const text = await res.text();

    return (text ? JSON.parse(text) : undefined) as T;
}

export async function api<T>(path: string, o?: Options): Promise<T> {
    const s = getSession();

    if (!s) {
        throw new ApiError(401, 'Not signed in');
    }

    if (s.demo) {
        const { answer } = await import('./demo/server');

        return (await answer(path, o)) as T;
    }

    try {
        return await request<T>(s.server, s.token, path, o);
    } catch (e) {
        if (e instanceof ApiError && e.status === 401 && getSession() === s) {
            setSession(null);
        }

        throw e;
    }
}
