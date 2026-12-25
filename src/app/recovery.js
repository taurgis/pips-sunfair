/** @file Coming back after the browser took the WebGL context away, and what is shown when no park can be drawn. */

import { showNotice } from '../ui/base/notice.js';

const PATIENCE_MS = 4000;

/**
 * @param {HTMLCanvasElement} canvas
 * @param {{ onLost(): void, onRestored(): void }} hooks
 */
export function watchContext(canvas, { onLost, onRestored }) {
  let timer = 0;
  let notice = null;

  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault(); // without this the browser never gives the context back
    onLost();
    timer = window.setTimeout(() => {
      notice = showNotice('base.contextLost');
    }, PATIENCE_MS);
  });
  // The painter could not draw the park, also not the lighter way (render/gl/health.js).
  canvas.addEventListener('paintfailed', (event) => {
    showNotice('draw.failed', /** @type {CustomEvent} */ (event).detail);
  });
  canvas.addEventListener('webglcontextrestored', () => {
    window.clearTimeout(timer);
    notice?.remove();
    notice = null;
    onRestored();
  });
}
