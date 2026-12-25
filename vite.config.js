import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { LATER_SETS, ON_DEMAND } from './tools/pack/later.mjs';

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
        // What the browser shows before it installs the game (tools/brand/screenshots.mjs).
        screenshots: [
          { src: 'icons/shot-park-upright.jpg', sizes: '1080x1920', type: 'image/jpeg', form_factor: 'narrow', label: 'A fair full of animals, in pixels' },
          { src: 'icons/shot-start-upright.jpg', sizes: '1080x1920', type: 'image/jpeg', form_factor: 'narrow', label: 'Pip as the sun over his island' },
          { src: 'icons/shot-park-wide.jpg', sizes: '1920x1080', type: 'image/jpeg', form_factor: 'wide', label: 'Rides, stalls and the sun on its arc' },
          { src: 'icons/shot-evening-wide.jpg', sizes: '1920x1080', type: 'image/jpeg', form_factor: 'wide', label: 'The fair with its evening lamps on' },
        ],
      },
      workbox: {
        // `bin`, `json` and `webp`: the baked pictures and shapes of the park.
        globPatterns: ['**/*.{js,css,html,png,webp,svg,woff2,txt,bin,json}'],
        // Install icons are only fetched when the game is put on the device. The
        // measuring page is not part of the app. The sets of later versions would never be drawn.
        globIgnores: [
          '**/node_modules/**/*', 'icons/**', 'splash/**', 'measure/**',
          ...[...LATER_SETS, ...ON_DEMAND].flatMap((set) => [`sheets/${set}.*`, `sheets/${set}-*`]),
        ],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [/\/measure(\/|$)/],
        cleanupOutdatedCaches: true,
        // A ride's set that is fetched later is kept once it came, so that the ride is there offline from then on. The
        // network goes first: a new version of the game brings new pictures under the same names.
        runtimeCaching: [{
          urlPattern: new RegExp(`/sheets/(${ON_DEMAND.join('|')})[.-]`),
          handler: 'NetworkFirst',
          options: { cacheName: 'pip-later' },
        }],
        // The first worker takes the page that brought it. Without this that page asks the network for every picture
        // it has not loaded yet, until it is opened again: no park for a child who is in the car by then.
        clientsClaim: true,
        // No skipWaiting: a new version waits, the update is applied on purpose.
      },
    }),
  ],
});
