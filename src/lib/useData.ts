import { useEffect, useState, useSyncExternalStore } from 'react';
import { onSession } from '../api/session';
import { player } from '../player/Player';

const cache = new Map<string, unknown>();
onSession(() => cache.clear());

/** Pre-fills the cache with a summary we already have, until the full fetch arrives. */
export function seedData(key: string, data: unknown) {
    if (!cache.has(key)) {
        cache.set(key, data);
    }
}

/** Fetch with a stale-while-revalidate cache, so going back is instant but never outdated. */
export function useData<T>(key: string, fetcher: () => Promise<T>) {
    const version = useSyncExternalStore(player.subscribe, () => player.state.dataVersion);
    const [refreshes, setRefreshes] = useState(0);
    const [result, setResult] = useState<{ key: string; data?: T; error?: string }>({ key });

    useEffect(() => {
        let live = true;

        fetcher().then(
            (data) => {
                cache.set(key, data);

                if (live) {
                    setResult({ key, data });
                }
            },
            (e: Error) => {
                if (live) {
                    const data = cache.get(key) as T | undefined;
                    setResult({ key, error: e.message, data });
                }
            },
        );

        return () => {
            live = false;
        };
        // fetcher is identified by key
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key, version, refreshes]);

    const current = result.key === key ? result : undefined;

    return {
        data: current?.data ?? (cache.get(key) as T | undefined),
        error: current?.error,
        refresh: () => setRefreshes((n) => n + 1),
    };
}
