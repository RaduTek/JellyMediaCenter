import { useLibraries } from '../../lib/libraries';
import { LibraryList } from './LibraryList';
import { LibrarySettings } from './LibrarySettings';

/** The libraries of the server, or the settings of one of them. */
export function MediaLibrary({ detail: id }: { detail?: string }) {
    const { libraries, error } = useLibraries();

    if (!libraries) {
        return <p className="facts">{error ?? 'Loading'}</p>;
    }

    const open = libraries.find((library) => library.Id === id);

    return open ? <LibrarySettings library={open} /> : <LibraryList libraries={libraries} />;
}
