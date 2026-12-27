import { Section } from '../../components/sections/Sections';
import { AUTOPLAY_TOPIC } from '../../lib/askForAutoplay';
import { Autoplay } from './Autoplay';
import { Controller } from './Controller';
import { DemoMedia } from './DemoMedia';
import { Keyboard } from './Keyboard';

/** The pages of the help, in the order they are listed. */
export const TOPICS: Section[] = [
    { id: 'controller', title: 'Controller', Content: Controller },
    { id: 'keyboard', title: 'Keyboard Shortcuts', Content: Keyboard },
    { id: AUTOPLAY_TOPIC, title: 'Intro Sound and Autoplay', Content: Autoplay },
    { id: 'demo', title: 'Demo Media', Content: DemoMedia },
];
