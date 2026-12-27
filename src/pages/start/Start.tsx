import { useMemo } from 'react';
import { getViews } from '../../api/library';
import { useData } from '../../lib/useData';
import { usePlayer } from '../../player/usePlayer';
import { Menu } from './Menu';
import { buildRows } from './rows';

export function Start() {
    const { data, error } = useData('views', () => getViews());
    const { item: playing } = usePlayer();
    const rows = useMemo(() => buildRows(data?.Items ?? [], playing), [data, playing]);

    if (!data && !error) {
        return <main className="screen start" />;
    }

    return <Menu rows={rows} error={error} />;
}
