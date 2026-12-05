import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// PWA (vite-plugin-pwa) is wired up in milestone 6.
export default defineConfig({
  plugins: [react()],
});
