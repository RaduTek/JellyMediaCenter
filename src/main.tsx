import '@fontsource/selawik/300.css';
import '@fontsource/selawik/400.css';
import '@fontsource/selawik/600.css';
import './styles/index.css';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';

createRoot(document.getElementById('root')!).render(<App />);
