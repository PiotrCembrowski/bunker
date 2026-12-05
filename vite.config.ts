import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// PWA (vite-plugin-pwa) is wired up in milestone 6.
export default defineConfig({
  plugins: [react()],
  // three.js alone is ~600 kB minified; it gets its own cached chunk.
  build: { target: 'es2022', chunkSizeWarningLimit: 800 },
});
