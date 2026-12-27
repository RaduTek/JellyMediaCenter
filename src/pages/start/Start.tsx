import { useMemo } from 'react';
import { useHiddenLibraries } from '../../lib/hiddenLibraries';
import { useLibraries } from '../../lib/libraries';
import { usePlayer } from '../../player/usePlayer';
import { Menu } from './Menu';
import { buildRows } from './rows';

export function Start() {
    const { libraries, error } = useLibraries();
    const { item: playing } = usePlayer();
    const hidden = useHiddenLibraries();

    const rows = useMemo(() => {
        const shown = libraries?.filter(({ Id }) => !hidden.includes(Id));

        return buildRows(shown ?? [], playing);
    }, [libraries, hidden, playing]);

    if (!libraries && !error) {
        return <main className="screen start" />;
    }

    return <Menu rows={rows} error={error} />;
}
