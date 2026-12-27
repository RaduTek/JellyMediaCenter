import { useEffect, useRef } from 'react';
import { getViews } from '../../api/library';
import { CheckBox } from '../../components/check-box/CheckBox';
import { showLibrary, useHiddenLibraries } from '../../lib/libraries';
import { useData } from '../../lib/useData';
import { Setting } from './Setting';

/** Which libraries the start menu offers. */
export function MediaLibrary() {
    const { data, error } = useData('views', getViews);
    const hidden = useHiddenLibraries();
    const list = useRef<HTMLDivElement>(null);
    // Live TV has no place on the start menu.
    const libraries = data?.Items.filter((view) => view.CollectionType !== 'livetv');
    const loaded = !!libraries;

    // They may arrive after the page has opened.
    useEffect(() => {
        list.current?.querySelector<HTMLElement>('[data-nav]')?.focus({ preventScroll: true });
    }, [loaded]);

    if (!libraries) {
        return <p className="facts">{error ?? 'Loading'}</p>;
    }

    return (
        <Setting title="Show on the start menu">
            <div className="list" ref={list}>
                {libraries.map(({ Id, Name }) => (
                    <CheckBox
                        key={Id}
                        label={Name}
                        on={!hidden.includes(Id)}
                        onChange={(on) => showLibrary(Id, on)}
                    />
                ))}
            </div>
        </Setting>
    );
}
