import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base: the build works from any folder on any static file server.
export default defineConfig({ base: './', plugins: [react()] });
