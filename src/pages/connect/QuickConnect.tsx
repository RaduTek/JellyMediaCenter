import { useEffect, useRef, useState } from 'react';
import { quickConnect } from '../../api/auth';
import { back, go } from '../../lib/router';
import { sound } from '../../lib/sound';
import { leave } from './leave';
import { SignInStep } from './types';
import { WizardPage } from './WizardPage';

const HOW =
    'On a device where you are signed in to Jellyfin, open your user menu, select Quick Connect ' +
    'and enter this code:';

/** Two groups of three are easier to carry over to another device. */
const grouped = (code: string) => code.replace(/^(\d{3})(\d{3})$/, '$1 $2');

export function QuickConnect({ found, onSignedIn }: SignInStep) {
    const [code, setCode] = useState('');
    const [error, setError] = useState('');
    const signedIn = useRef(onSignedIn);
    signedIn.current = onSignedIn;

    useEffect(() => {
        const leaving = new AbortController();
        const { signal } = leaving;

        const run = async () => {
            try {
                const session = await quickConnect(found.server, found.name, setCode, signal);

                if (!signal.aborted) {
                    signedIn.current(session);
                }
            } catch (e) {
                if (!signal.aborted) {
                    void sound('error');
                    setCode('');
                    setError((e as Error).message);
                }
            }
        };

        void run();

        return () => leaving.abort();
    }, [found]);

    const commands = (
        <>
            <button
                className="btn framed other"
                data-nav
                data-autofocus
                autoFocus
                type="button"
                onClick={() => go('connect', 'password')}
            >
                Sign In Manually
            </button>
            <button className="btn framed" data-nav type="button" onClick={back}>
                Back
            </button>
            <button className="btn framed" data-nav type="button" disabled>
                Next
            </button>
            <button className="btn framed" data-nav type="button" onClick={() => leave(2)}>
                Cancel
            </button>
        </>
    );

    return (
        <WizardPage step={2} title={`Sign in to ${found.name}`} commands={commands}>
            {error ? (
                <p className="wizard-message" role="alert">
                    {error} You can sign in with your user name and password instead.
                </p>
            ) : (
                <>
                    <p>{HOW}</p>
                    <output className="wizard-code">{grouped(code)}</output>
                    <p className="wizard-example">
                        You will be signed in as soon as the code is approved.
                    </p>
                </>
            )}
        </WizardPage>
    );
}
