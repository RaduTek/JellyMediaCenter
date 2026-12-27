import { cameBack } from '../../lib/router';
import { FadedTitle } from '../faded-title/FadedTitle';
import { SectionList } from './SectionList';

export interface Section {
    /** Part of the address. */
    id: string;
    title: string;
    Content: React.ComponentType<{ detail?: string }>;
}

interface Props {
    /** The address of the list. */
    page: string;
    title: string;
    sections: Section[];
    /** The one that is open. Without it they are listed. */
    open?: string;
    /** What is open on that page, if it has pages of its own. */
    detail?: string;
}

/** A list of pages, or one of them, after Options.Home.xml and the pages it leads to. */
export function Sections({ page, title, sections, open: id, detail }: Props) {
    const open = sections.find((section) => section.id === id);
    const classes = ['screen sections', page, open && 'part', cameBack() && 'returned'];

    return (
        <main className={classes.filter(Boolean).join(' ')}>
            <div className="sections-stage">
                <FadedTitle>{title}</FadedTitle>
                <div className="sections-content">
                    {open && <h2 className="sections-name">{open.title}</h2>}
                    {open && <open.Content detail={detail} />}
                    {!open && <SectionList page={page} sections={sections} />}
                </div>
            </div>
        </main>
    );
}
