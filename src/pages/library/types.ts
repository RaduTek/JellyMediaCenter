import { ItemList, Query } from '../../api/types';
import { LIBRARY } from '../../icons';

export interface Pivot {
    id: string;
    label: string;
    load: (viewId: string) => Promise<ItemList>;
    /** Loads the contents of one entry of this pivot, for groupings such as genre. */
    loadGroup?: (viewId: string, groupId: string) => Promise<ItemList>;
    /** The query parameter that picks such a group. */
    groupBy?: string;
    /** What this pivot leaves out, so that "play all" does too. */
    only?: Query;
}

export interface PageAction {
    label: string;
    icon: keyof typeof LIBRARY;
    run: () => void;
}
