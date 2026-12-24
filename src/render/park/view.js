/**
 * @file What is in view, roughly and generously, so that nothing is worked out in full for what cannot be seen. A margin
 * is in large pixels round the screen and covers how far what stands there can reach into it: its height, its shadow
 * and, in the evening, its light.
 */
import { TILE_H, TILE_W } from '../../shared/iso.js';

/** How far a ride reaches, with all that moves on it and its warm light; its riders go with it. */
const RIDE_REACH = 512;
/** A stall with its friend, or somebody on foot with their shadow and what hangs over their head. */
const FOOT_REACH = 320;

export function createInView() {
  let x0 = -Infinity;
  let y0 = -Infinity;
  let x1 = Infinity;
  let y1 = Infinity;
  let seen = (x, y) => [x, y];

  /** Is the tile x, y on the screen, or within `reach` of it? */
  function within(x, y, reach) {
    [x, y] = seen(x, y);
    const px = ((x - y) * TILE_W) / 2;
    const py = ((x + y) * TILE_H) / 2;
    return px > x0 - reach && px < x1 + reach && py > y0 - reach && py < y1 + reach;
  }

  return {
    /** @param {{ x: number, y: number, zoom: number }} camera @param {{ width: number, height: number }} size of the screen */
    aim(looks, size, how) {
      seen = how ?? seen;
      const [cx, cy] = seen(looks.x, looks.y);
      const camera = { x: cx, y: cy, zoom: looks.zoom };
      const px = ((camera.x - camera.y) * TILE_W) / 2;
      const py = ((camera.x + camera.y) * TILE_H) / 2;
      const wide = size.width / camera.zoom / 2;
      const high = size.height / camera.zoom / 2;
      x0 = px - wide;
      x1 = px + wide;
      y0 = py - high;
      y1 = py + high;
    },
    /** Could something of a ride whose middle is at x, y be seen? @param {number} x @param {number} y */
    ride: (x, y) => within(x, y, RIDE_REACH),
    /** Could somebody on foot at x, y be seen, or a stall? @param {number} x @param {number} y */
    foot: (x, y) => within(x, y, FOOT_REACH),
  };
}

/** @typedef {ReturnType<typeof createInView>} InView */
