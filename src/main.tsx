import '@fontsource/selawik/300.css';
import '@fontsource/selawik/400.css';
import '@fontsource/selawik/600.css';
import './styles/index.css';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { Opening } from './app/Opening';
import { limitKeyRepeat } from './input/repeat';
import { keepPreloaded } from './lib/preload';

keepPreloaded();
limitKeyRepeat();

// The opening comes first, so that it sees keys and clicks before the app does.
const root = (
    <>
        <Opening />
        <App />
    </>
);

createRoot(document.getElementById('root')!).render(root);
