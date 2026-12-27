import { signOut } from '../api/auth';
import { ask } from './dialog';

export function askToSignOut() {
    ask({
        title: 'Sign out?',
        message: 'You will need to sign in again next time.\nAre you sure you want to sign out?',
        choices: [{ label: 'Yes', run: signOut }, { label: 'No' }],
        first: 1,
    });
}
