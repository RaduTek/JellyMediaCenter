const source = (name: string) => `./wmc/welcome.${name}.webp`;

const SCREENS =
    'Made for TVs, computers, tablets and phones. ' +
    'Use a keyboard, a mouse, touch or a game controller.';

/** What the app can do, in the order of the carousel. tools/welcome makes the pictures. */
export const SLIDES = [
    {
        picture: source('logo'),
        title: 'Welcome to Jelly Media Center',
        text: 'Your Jellyfin library, with the looks of Windows Media Center.',
    },
    {
        picture: source('start'),
        title: 'Everything from your couch',
        text: 'Find your way around with the arrow keys of a keyboard or a remote control.',
    },
    {
        picture: source('details'),
        title: 'Movies and TV shows',
        text: 'Browse your collection by its covers, and carry on watching where you left off.',
    },
    {
        picture: source('pictures'),
        title: 'Pictures and videos',
        text: 'See your own photos and home videos on the big screen.',
    },
    {
        picture: source('devices'),
        title: 'On all of your screens',
        text: SCREENS,
    },
    {
        picture: source('music'),
        title: 'Music',
        text: 'Listen to your albums and playlists in front of a wall of their covers.',
    },
];
