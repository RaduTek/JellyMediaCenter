import { Account } from './Account';
import { Display } from './Display';
import { Interface } from './Interface';
import { MediaLibrary } from './MediaLibrary';
import { Music } from './Music';
import { Videos } from './Videos';

/** The pages of the settings, in the order they are listed. Their ids are part of the address. */
export const PARTS = [
    { id: 'interface', title: 'Interface', Content: Interface },
    { id: 'display', title: 'Display', Content: Display },
    { id: 'music', title: 'Music', Content: Music },
    { id: 'videos', title: 'Videos', Content: Videos },
    { id: 'library', title: 'Media Library', Content: MediaLibrary },
    { id: 'account', title: 'Account', Content: Account },
];
