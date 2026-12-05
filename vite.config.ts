import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    // Installable and playable offline. A new version is fetched in the
    // background and used from the next launch, so a run is never reloaded mid-dig.
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'script-defer',
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        name: 'Last Shelter',
        short_name: 'Last Shelter',
        description: 'Dig up your backyard, sell what you find and build the cosiest bunker on the street before the clock strikes midnight.',
        theme_color: '#E8B530',
        background_color: '#E8B530',
        display: 'standalone',
        orientation: 'any',
        start_url: '/',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // The ?debug panel (lil-gui, stats-gl) loads on demand and isn't worth caching.
        globIgnores: ['**/lil-gui*.js', '**/main-*.js'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        // Google Fonts: the CSS revalidates, the font files are kept for a year.
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/,
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'google-fonts-css' },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts',
              expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  // three.js alone is ~600 kB minified; it gets its own cached chunk.
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      output: {
        manualChunks: (id) => (/node_modules[\\/](three|postprocessing)[\\/]/.test(id) ? 'three' : undefined),
      },
    },
  },
});
