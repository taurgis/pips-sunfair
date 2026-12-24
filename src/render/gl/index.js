/**
 * @file The painter. A stand-in until package GL: it keeps the size and knows where a tile is on the screen,
 * and paints nothing. The stand-in park view draws for itself.
 */
import { fromPixel, toPixel } from '../../shared/iso.js';

/**
 * @param {HTMLCanvasElement} canvas
 * @returns {import('../../contracts.js').Painter}
 */
export function createPainter(canvas) {
  const view = { x: 32, y: 40, zoom: 0.5 };
  let size = { width: canvas.clientWidth || 1, height: canvas.clientHeight || 1 };
  const stats = { calls: 0, sprites: 0, blocks: 0, bytes: 0, pixels: 0 };

  const toScreen = (x, y, height = 0) => {
    const [px, py] = toPixel(x, y, height);
    const [cx, cy] = toPixel(view.x, view.y);
    return /** @type {[number, number]} */ ([size.width / 2 + (px - cx) * view.zoom, size.height / 2 + (py - cy) * view.zoom]);
  };

  return {
    gl: /** @type {any} */ (null),
    load: () => Promise.resolve(),
    drop() {},
    has: () => true,
    id: () => 0,
    still() {},
    put() {},
    lines() {},
    map() {},
    frame(camera) {
      Object.assign(view, camera);
    },
    toScreen,
    toTile(sx, sy) {
      const [cx, cy] = toPixel(view.x, view.y);
      return fromPixel(cx + (sx - size.width / 2) / view.zoom, cy + (sy - size.height / 2) / view.zoom);
    },
    resize(width, height) {
      size = { width, height };
    },
    setQuality() {},
    stats,
    lose() {},
    dispose() {},
  };
}
