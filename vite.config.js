import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { manifest, offline } from 'pips-engine/page/install.mjs';
import { unsupportedPlugin } from 'pips-engine/page/plugin.mjs';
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
    // The script for old browsers, `unsupported.js`, comes from the engine with this game's name.
    unsupportedPlugin('Sunfair'),
    VitePWA({
      // 'prompt': a new version waits; src/platform/pwa.js decides when to apply it,
      // so a child is never reloaded in the middle of building.
      registerType: 'prompt',
      // Without this the virtual register module makes `vite dev` answer HTTP 500.
      devOptions: { enabled: true },
      includeManifestIcons: false,
      manifest: manifest({
        folder: 'pips-sunfair',
        name: "Pip's Sunfair",
        shortName: 'Sunfair',
        description: 'Run a fun fair and turn the sun back. A game for children. No ads, no tracking, plays offline.',
        colour: '#5da84e',
        // Sunfair does not ask a browser to show the game that is open already.
        focusExisting: false,
        // What the browser shows before it installs the game (tools/brand/screenshots.mjs).
        screenshots: [
          { src: 'icons/shot-park-upright.jpg', sizes: '1080x1920', type: 'image/jpeg', form_factor: 'narrow', label: 'A fair full of animals, in pixels' },
          { src: 'icons/shot-start-upright.jpg', sizes: '1080x1920', type: 'image/jpeg', form_factor: 'narrow', label: 'Pip as the sun over his island' },
          { src: 'icons/shot-park-wide.jpg', sizes: '1920x1080', type: 'image/jpeg', form_factor: 'wide', label: 'Rides, stalls and the sun on its arc' },
          { src: 'icons/shot-evening-wide.jpg', sizes: '1920x1080', type: 'image/jpeg', form_factor: 'wide', label: 'The fair with its evening lamps on' },
        ],
      }),
      workbox: offline({
        // `bin`, `json` and `webp`: the baked pictures and shapes of the park.
        kinds: ['js', 'css', 'html', 'png', 'webp', 'svg', 'woff2', 'txt', 'bin', 'json'],
        // Install icons are only fetched when the game is put on the device. The
        // measuring page is not part of the app. The sets of later versions would never be drawn.
        ignore: [
          '**/node_modules/**/*', 'icons/**', 'splash/**', 'measure/**',
          ...[...LATER_SETS, ...ON_DEMAND].flatMap((set) => [`sheets/${set}.*`, `sheets/${set}-*`]),
        ],
        maxMB: 6,
        denylist: [/\/measure(\/|$)/],
        // A ride's set that is fetched later is kept once it came, so that the ride is there offline from then on. The
        // network goes first: a new version of the game brings new pictures under the same names.
        runtimeCaching: [{
          // Not with `?fresh` behind it (render/gl/sheets.js): that is asked of the server.
          urlPattern: new RegExp(`/sheets/(${ON_DEMAND.join('|')})[.-][^?]*$`),
          handler: 'NetworkFirst',
          options: { cacheName: 'pip-later' },
        }],
      }),
    }),
  ],
});
