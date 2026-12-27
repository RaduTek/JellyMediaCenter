import { Item, Session } from '../types';

/** An item of the catalogue, with what Jellyfin would keep to itself. */
export interface DemoItem extends Item {
    ParentId?: string;
    DateCreated?: string;
    /** For music the artists of the album, whoever plays on the song. */
    ArtistIds?: string[];
    GenreIds?: string[];
    /** The songs of a playlist, in its order. */
    Songs?: string[];
    /** Where the media is. */
    Url?: string;
    Subtitles?: { Label: string; Language: string; Url: string }[];
}

/** Who made a file, as its licence asks to say. */
export interface Credit {
    title: string;
    author: string;
    license: string;
    licenseUrl?: string;
    /** Its page on Wikimedia Commons. */
    page: string;
}

export interface CreditGroup {
    title: string;
    credits: Credit[];
}

/** Written by tools/demo/build.mjs. */
export interface Catalogue {
    items: DemoItem[];
    credits: CreditGroup[];
}

export const DEMO_SESSION: Session = {
    server: 'Wikimedia Commons',
    serverName: 'Demo library',
    userId: 'demo',
    userName: 'Demo',
    token: '',
    demo: true,
};
