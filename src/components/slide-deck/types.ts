export interface Slide {
    title: string;
    content: React.ReactNode;
}

export interface Command {
    id: string;
    label: string;
    icon: 'play' | 'add' | 'restart';
    detail?: string;
    run: () => void;
}

export interface Deck {
    id: string;
    heading?: [string, string, string];
    picture?: { src?: string; shape: 'square' | 'tall' | 'wide' };
    /** The usual one comes last, next to the slides; it is selected at first. */
    commands: Command[];
    slides: Slide[];
    error?: string;
}

export interface Showing {
    open: boolean;
    onClosed: () => void;
}
