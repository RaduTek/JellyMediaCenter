import { useMemo } from 'react';
import { getViews } from '../../api/library';
import { useHiddenLibraries } from '../../lib/libraries';
import { useData } from '../../lib/useData';
import { usePlayer } from '../../player/usePlayer';
import { Menu } from './Menu';
import { buildRows } from './rows';

export function Start() {
    const { data, error } = useData('views', () => getViews());
    const { item: playing } = usePlayer();
    const hidden = useHiddenLibraries();

    const rows = useMemo(() => {
        const views = data?.Items.filter(({ Id }) => !hidden.includes(Id));

        return buildRows(views ?? [], playing);
    }, [data, hidden, playing]);

    if (!data && !error) {
        return <main className="screen start" />;
    }

    return <Menu rows={rows} error={error} />;
}
