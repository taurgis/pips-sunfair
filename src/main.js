/** @file Wiring only: build every module and connect the screens. */

import './polyfills.js';
import { registerPwa } from './platform/pwa.js';

function boot() {
  document.getElementById('loading')?.classList.add('is-done');
  registerPwa({ canApply: () => true, onUpdateReady: () => {} })
    .catch((error) => console.warn('No offline support this time', error));
}

// public/unsupported.js sets the flag on a browser that cannot run the game.
if (!window.__PIP_UNSUPPORTED__) boot();
