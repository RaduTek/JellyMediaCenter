import { askToSignOut } from '../../lib/askToSignOut';
import { go } from '../../lib/router';

/** What the account page says while there is no account. */
export function DemoAccount() {
    return (
        <>
            <p className="account-note">
                This is the demo. Its music, pictures and videos come from Wikimedia Commons.
                Favorites, playlists and watched marks are forgotten when the page is reloaded.
            </p>
            <button className="btn wide" data-nav data-autofocus autoFocus onClick={askToSignOut}>
                Leave Demo
            </button>
            <button className="btn wide" data-nav onClick={() => go('help', 'demo')}>
                Demo Media
            </button>
        </>
    );
}
