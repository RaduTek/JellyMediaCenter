import '@fontsource/selawik/300.css';
import '@fontsource/selawik/400.css';
import '@fontsource/selawik/600.css';
import './styles/index.css';
import { createRoot } from 'react-dom/client';
import { Root } from './app/Root';
import { watchControllers } from './input/controller';
import { limitKeyRepeat } from './input/repeat';
import { keepPreloaded } from './lib/preload';

keepPreloaded();
limitKeyRepeat();
watchControllers();

createRoot(document.getElementById('root')!).render(<Root />);
