import { FadedTitle } from '../../components/faded-title/FadedTitle';
import { cameBack } from '../../lib/router';
import { PartList } from './PartList';
import { PARTS } from './parts';

/** The list of pages, or one of them, after Options.Home.xml and the pages it leads to. */
export function Settings({ part }: { part?: string }) {
    const open = PARTS.find(({ id }) => id === part);
    const classes = ['screen settings', open && 'part', cameBack() && 'returned'];

    return (
        <main className={classes.filter(Boolean).join(' ')}>
            <div className="settings-stage">
                <FadedTitle>settings</FadedTitle>
                <div className="settings-content">
                    {open && <h2 className="settings-name">{open.title}</h2>}
                    {open ? <open.Content /> : <PartList />}
                </div>
            </div>
        </main>
    );
}
