import { useEffect, useRef, useState } from 'react';
import { findServer } from '../../api/auth';
import { back } from '../../lib/router';
import { sound } from '../../lib/sound';
import { leave } from './leave';
import { Server } from './types';
import { WizardPage } from './WizardPage';

/** The address that worked last. */
const LAST = 'jmc.server';

/** config.json sits next to index.html and can preset the server for a household. */
async function presetAddress() {
    const response = await fetch('./config.json');
    const { server } = (await response.json()) as { server?: string };

    return server ?? '';
}

export function Address({ onFound }: { onFound: (server: Server) => void }) {
    const [address, setAddress] = useState(() => localStorage.getItem(LAST) ?? '');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const here = useRef(true);

    useEffect(() => {
        here.current = true;

        const preset = async () => {
            const server = await presetAddress();
            setAddress((typed) => typed || server);
        };

        // There may be no such file.
        preset().catch(() => {});

        return () => {
            here.current = false;
        };
    }, []);

    const connect = async () => {
        if (busy) {
            return;
        }

        setBusy(true);
        setError('');

        try {
            const found = await findServer(address);

            // Unless the page was left in the meantime.
            if (here.current) {
                localStorage.setItem(LAST, found.server);
                onFound(found);
            }
        } catch (e) {
            if (here.current) {
                void sound('error');
                setError((e as Error).message);
            }
        } finally {
            setBusy(false);
        }
    };

    const commands = (
        <>
            <button className="btn framed" data-nav type="button" onClick={back}>
                Back
            </button>
            <button className="btn framed" data-nav type="submit">
                Next
            </button>
            <button className="btn framed" data-nav type="button" onClick={() => leave(1)}>
                Cancel
            </button>
        </>
    );

    return (
        <WizardPage
            step={1}
            title="Enter the address of your server"
            commands={commands}
            onSubmit={() => void connect()}
        >
            <label htmlFor="wizard-address">
                Type the address at which you open Jellyfin in a web browser.
            </label>
            <input
                id="wizard-address"
                data-nav
                data-autofocus
                autoFocus
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                inputMode="url"
                autoComplete="off"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
            />
            <p className="wizard-example">
                For example 192.168.1.10:8096 or https://jellyfin.example.com
            </p>
            <p className="wizard-message" role="status">
                {busy ? 'Looking for the server...' : error}
            </p>
        </WizardPage>
    );
}
