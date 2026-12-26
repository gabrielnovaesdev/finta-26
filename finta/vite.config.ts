import { defineConfig } from 'vite';
// Relative addresses: the same build works at the root, in a folder of GitHub Pages and inside an app.
export default defineConfig({ base: './', server: { port: 5226, strictPort: true, open: false }, build: { target: 'es2022', chunkSizeWarningLimit: 1400 } });
