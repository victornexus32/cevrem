import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // GitHub Pages serves the site under /cevrem/; the Android app loads it from its own root.
  base: process.env.CAP ? './' : '/cevrem/',
  plugins: [react()],
  define: { __APP_VERSION__: JSON.stringify(process.env.APP_VERSION || '1.0.0') },
  worker: { format: 'es' },
  build: { target: 'es2022', chunkSizeWarningLimit: 1200 }
});
