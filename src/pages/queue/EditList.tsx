import { ListPage } from '../../components/list-page/ListPage';
import { back } from '../../lib/router';
import { usePlayer } from '../../player/usePlayer';
import { EditSongs } from './EditSongs';

/** After Audio.EditPlaylist.xml. Changes apply at once, so there is only one way out. */
export function EditList() {
    const { queue } = usePlayer();

    const done = (
        <button className="btn" data-nav data-autofocus autoFocus onClick={back}>
            Done
        </button>
    );

    return (
        <ListPage title="edit list" commands={done}>
            <EditSongs queue={queue} />
        </ListPage>
    );
}
