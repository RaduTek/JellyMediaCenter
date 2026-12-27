import { useEffect, useRef, useState } from 'react';
import { findServer, quickConnect, signIn } from './api';
import { sound } from './sound';

const LAST = 'jmc.server';

export function Login() {
  const [address, setAddress] = useState(localStorage.getItem(LAST) ?? '');
  const [found, setFound] = useState<{ server: string; name: string } | null>(null);
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const polling = useRef<AbortController | null>(null);

  // config.json sits next to index.html and can preset the server for a household.
  useEffect(() => {
    if (!address)
      fetch('./config.json')
        .then((r) => r.json())
        .then((c: { server?: string }) => c.server && setAddress((a) => a || c.server!))
        .catch(() => {});
    return () => polling.current?.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const run = async (job: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await job();
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
      setError((e as Error).message);
      void sound('error');
    } finally {
      setBusy(false);
    }
  };
  const connect = () =>
    run(async () => {
      const f = await findServer(address);
      localStorage.setItem(LAST, f.server);
      setFound(f);
    });
  const useCode = () =>
    run(async () => {
      polling.current = new AbortController();
      try {
        await quickConnect(found!.server, found!.name, setCode, polling.current.signal);
        void sound('intro');
      } finally {
        setCode('');
      }
    });

  return (
    <main className="screen login">
      <h1>{found ? found.name : 'connect to jellyfin'}</h1>
      {!found ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void connect();
          }}
        >
          <label>
            Server address
            <input
              data-nav
              data-autofocus
              autoFocus
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="192.168.1.10:8096"
              autoCapitalize="none"
              spellCheck={false}
            />
          </label>
          <div className="actions inline">
            <button className="btn" data-nav disabled={busy}>
              {busy ? 'Connecting' : 'Connect'}
            </button>
          </div>
        </form>
      ) : code ? (
        <div className="code">
          <p>In Jellyfin on another device, open Quick Connect and enter this code:</p>
          <output>{code}</output>
          <div className="actions inline">
            <button className="btn" data-nav data-autofocus onClick={() => polling.current?.abort()}>
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void run(async () => {
              await signIn(found.server, found.name, name, password);
              void sound('intro');
            });
          }}
        >
          <label>
            User name
            <input
              data-nav
              data-autofocus
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
            />
          </label>
          <label>
            Password
            <input data-nav type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
          </label>
          <div className="actions inline">
            <button className="btn" data-nav disabled={busy}>
              Sign In
            </button>
            <button className="btn" data-nav type="button" disabled={busy} onClick={useCode}>
              Use Quick Connect
            </button>
            <button className="btn" data-nav type="button" onClick={() => setFound(null)}>
              Change Server
            </button>
          </div>
        </form>
      )}
      {error && <p className="error">{error}</p>}
    </main>
  );
}
