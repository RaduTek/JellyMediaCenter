import { useEffect } from 'react';
import { useRoute } from '../../lib/router';
import { Panel } from './Panel';
import { closeMenu, useMenu } from './menu';

export function ContextMenu() {
    const shown = useMenu();
    const route = useRoute();
    useEffect(() => closeMenu(), [route]);

    return shown && <Panel key={shown.at} shown={shown} />;
}
