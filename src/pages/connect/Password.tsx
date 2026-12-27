import { useEffect, useRef, useState } from 'react';
import { signIn } from '../../api/auth';
import { back } from '../../lib/router';
import { sound } from '../../lib/sound';
import { leave } from './leave';
import { SignInStep } from './types';
import { WizardPage } from './WizardPage';

export function Password({ found, onSignedIn }: SignInStep) {
    const [name, setName] = useState('');
    const [password, setPassword] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const here = useRef(true);

    useEffect(() => {
        here.current = true;

        return () => {
            here.current = false;
        };
    }, []);

    const submit = async () => {
        if (busy) {
            return;
        }

        setBusy(true);
        setError('');

        try {
            const session = await signIn(found.server, found.name, name, password);

            // Unless the page was left in the meantime.
            if (here.current) {
                onSignedIn(session);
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
                Sign In
            </button>
            <button className="btn framed" data-nav type="button" onClick={() => leave(3)}>
                Cancel
            </button>
        </>
    );

    return (
        <WizardPage
            step={3}
            title={`Sign in to ${found.name}`}
            commands={commands}
            onSubmit={() => void submit()}
        >
            <label htmlFor="wizard-name">User name</label>
            <input
                id="wizard-name"
                data-nav
                data-autofocus
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
            />
            <label htmlFor="wizard-password">Password</label>
            <input
                id="wizard-password"
                data-nav
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
            />
            <p className="wizard-message" role="status">
                {busy ? 'Signing in...' : error}
            </p>
        </WizardPage>
    );
}
