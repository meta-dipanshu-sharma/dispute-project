import { defineConfig } from 'vite';

/** Serves the finished build for the browser tests, and passes API calls to the backend. */
export default defineConfig({
  root: 'dist/frontend/browser',
  build: { outDir: '.' },
  preview: { port: 4300, strictPort: true, proxy: { '/api': 'http://localhost:8300' } },
});
