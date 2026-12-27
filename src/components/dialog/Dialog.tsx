import { useEffect } from 'react';
import { closeDialog, useDialog } from '../../lib/dialog';
import { useRoute } from '../../lib/router';
import { DialogPanel } from './DialogPanel';

/** The question that is being asked, if any. See lib/dialog.ts. */
export function Dialog() {
    const shown = useDialog();
    const route = useRoute();

    // It belongs to the page it was asked on, and does not outlive the session either.
    useEffect(() => closeDialog, [route]);

    return shown && <DialogPanel shown={shown} />;
}
