import { FormEvent, useState } from 'react';
import { createPlaylist } from '../../api/library';
import { ListPage } from '../../components/list-page/ListPage';
import { back } from '../../lib/router';
import { sound } from '../../lib/sound';
import { player } from '../../player/Player';

const FORM = 'save-playlist';

/** After Audio.SavePlaylist.xml. The songs are saved in the order in which they play now. */
export function SavePlaylist() {
    const [name, setName] = useState('');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    const save = async (e: FormEvent) => {
        e.preventDefault();

        if (saving) {
            return;
        }

        if (!name.trim()) {
            void sound('error');
            setError('The playlist needs a name.');

            return;
        }

        setSaving(true);
        setError('');

        try {
            await createPlaylist(name.trim(), player.state.queue);
        } catch {
            void sound('error');
            setSaving(false);
            setError('The playlist could not be saved. Please try again.');

            return;
        }

        player.changed();

        // Unless the page was left in the meantime.
        if (document.getElementById(FORM)) {
            back();
        }
    };

    const commands = (
        <>
            <button className="btn" data-nav type="submit" form={FORM}>
                Save
            </button>
            <button className="btn" data-nav onClick={back}>
                Cancel
            </button>
        </>
    );

    return (
        <ListPage title="save as playlist" commands={commands}>
            <form id={FORM} className="queue-name" onSubmit={(e) => void save(e)}>
                <label htmlFor="playlist-name">Type a name for the playlist.</label>
                <input
                    id="playlist-name"
                    className="edit-box"
                    data-nav
                    data-autofocus
                    autoFocus
                    autoComplete="off"
                    maxLength={150}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                />
                <p role="status">{saving ? 'Saving...' : error}</p>
            </form>
        </ListPage>
    );
}
