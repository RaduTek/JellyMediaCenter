import { signOut } from '../api/auth';
import { getSession } from '../api/session';
import { ask } from './dialog';

const SIGN_OUT = {
    title: 'Sign out?',
    message: 'You will need to sign in again next time.\nAre you sure you want to sign out?',
};

const LEAVE_DEMO = {
    title: 'Leave the demo?',
    message: 'This leads back to the welcome page,\nwhere you can connect to your own server.',
};

export function askToSignOut() {
    const question = getSession()?.demo ? LEAVE_DEMO : SIGN_OUT;

    ask({
        ...question,
        choices: [{ label: 'Yes', run: signOut }, { label: 'No' }],
        first: 1,
    });
}
