import '@fontsource/selawik/300.css';
import '@fontsource/selawik/400.css';
import '@fontsource/selawik/600.css';
import './styles/index.css';
import { createRoot } from 'react-dom/client';
import { Root } from './app/Root';
import { watchControllers } from './input/controller';
import { limitKeyRepeat } from './input/repeat';
import { watchActivity } from './lib/activity';
import { keepPreloaded } from './lib/preload';
import { watchWindowControls } from './lib/windowControls';
import { watchMediaSession } from './player/mediaSession';

watchActivity();
keepPreloaded();
watchWindowControls();
limitKeyRepeat();
watchControllers();
watchMediaSession();

createRoot(document.getElementById('root')!).render(<Root />);
