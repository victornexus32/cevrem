import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // GitHub Pages serves the site under /cevrem/; the Android app loads it from its own root.
  base: process.env.CAP ? './' : '/cevrem/',
  plugins: [react()],
  build: { chunkSizeWarningLimit: 1200 }
});
