import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import svgr from 'vite-plugin-svgr';

// An SVG imported with "?react" becomes a component, so CSS can reach into it.
// Relative base: the build works from any folder on any static file server.
export default defineConfig({ base: './', plugins: [react(), svgr()] });
