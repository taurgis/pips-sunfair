/** @file Where the view has to be so that a few places are seen together, above the tray and below Pip's words. */
import { HEIGHT_PX, fromPixel, toPixel } from '../shared/iso.js';

/** @typedef {import('./game.js').Desk} Desk */

/** The part of the screen, across and down, that the places may take. */
const ACROSS = 0.8;
const DOWN = 0.5;
/** Never further away than this. */
const FARTHEST = 0.35;

/**
 * @param {Desk} desk
 * @param {[number, number][]} places in tiles
 * @param {{ closest: number, tall?: number }} how `closest`: no closer than this zoom. `tall`: room above each place, in tiles
 * @returns {{ x: number, y: number, zoom: number }} for `camera.to`
 */
export function frame(desk, places, { closest, tall = 1.5 }) {
  const seen = (u, v) => desk.painter.seen?.(u, v) ?? [u, v];
  const back = (u, v) => /** @type {[number, number]} */ (desk.painter.back?.(u, v) ?? [u, v]);
  const pixels = places.map(([x, y]) => toPixel(...seen(x, y)));
  const across = pixels.map(([px]) => px);
  const down = pixels.flatMap(([, py]) => [py, py - tall * HEIGHT_PX]);
  const [left, right, top, foot] = [Math.min(...across), Math.max(...across), Math.min(...down), Math.max(...down)];
  const { innerWidth: width, innerHeight: height } = window;
  const fits = Math.min((ACROSS * width) / Math.max(1, right - left), (DOWN * height) / Math.max(1, foot - top));
  const [x, y] = back(...fromPixel((left + right) / 2, (top + foot) / 2));
  return { x, y, zoom: Math.max(FARTHEST, Math.min(closest, fits)) };
}
