import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  build: {
    target: ['es2021', 'safari15'],
    sourcemap: true,
    chunkSizeWarningLimit: 1000,
  },
  // The day is worked out in a worker. Safari 15 has no module workers.
  worker: { format: 'iife' },
  plugins: [
    VitePWA({
      // 'prompt': a new version waits; src/platform/pwa.js decides when to apply it,
      // so a child is never reloaded in the middle of building.
      registerType: 'prompt',
      // Without this the virtual register module makes `vite dev` answer HTTP 500.
      devOptions: { enabled: true },
      includeManifestIcons: false,
      manifest: {
        // Resolved against the origin, which the other Pip games share: keep the folder in it.
        id: '/pips-sunfair/',
        name: "Pip's Sunfair",
        short_name: 'Sunfair',
        lang: 'en',
        dir: 'ltr',
        description: 'Run a fun fair and turn the sun back. A game for children. No ads, no tracking, plays offline.',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'any',
        background_color: '#5da84e',
        theme_color: '#5da84e',
        prefer_related_applications: false,
        categories: ['games', 'education', 'kids'],
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // `bin`, `json` and `webp`: the baked pictures and shapes of the park.
        globPatterns: ['**/*.{js,css,html,png,webp,svg,woff2,txt,bin,json}'],
        // Install icons are only fetched when the game is put on the device. The
        // measuring page is not part of the app.
        globIgnores: ['**/node_modules/**/*', 'icons/**', 'splash/**', 'measure/**'],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [/\/measure(\/|$)/],
        cleanupOutdatedCaches: true,
        // No skipWaiting or clientsClaim: the update is applied on purpose.
      },
    }),
  ],
});
