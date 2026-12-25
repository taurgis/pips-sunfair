/**
 * @file A rainbow for a short while after a shower: six bands of small squares over the top of what is on the
 * screen, clear of the arc of the sun, so that a child sees it wherever it looks. It comes and goes softly and
 * lets the park be seen through it.
 */
import { HEIGHT_PX, TILE_W } from '../../shared/iso.js';

/** @typedef {import('./specks.js').Specks} Specks */

/** Ticks after the shower at which it starts, how long it stays, and how long it takes to come and go. */
export const AFTER = 6;
export const STAYS = 100;
const SOFT = 16;
/** Red outside, violet inside. */
const BANDS = [[1, 0.42, 0.42], [1, 0.66, 0.34], [1, 0.9, 0.42], [0.55, 0.86, 0.5], [0.45, 0.72, 1], [0.7, 0.55, 0.95]];
/** What the arc of the sun takes at the top of the screen, in pixels. */
const UNDER = 112;
const STEPS = 110;

/** How clearly it shows at tick t after a shower that ends at `to`. */
export const rainbowAt = (to, t) => Math.max(0, Math.min(1, (t - to - AFTER) / SOFT, (to + AFTER + STAYS - t) / SOFT));

/**
 * @param {Specks} specks @param {number} much 0 to 1
 * @param {import('./fireworks.js').Seen} seen the camera and the screen
 */
export function rainbow(specks, much, seen) {
  if (much <= 0) return;
  const radius = Math.min(seen.width, seen.height) * 0.42;
  const band = radius * 0.028;
  const down = UNDER + radius - seen.height / 2;
  const [rx, ry] = specks.right;
  for (let n = 0; n < BANDS.length; n++) {
    const r = radius - n * band;
    for (let i = 0; i <= STEPS; i++) {
      const a = (i / STEPS) * Math.PI;
      // Pixels from the middle of the screen, then the place in the park that is drawn there.
      const across = (Math.cos(a) * r) / (TILE_W * seen.zoom);
      const up = (Math.sin(a) * r - down) / (HEIGHT_PX * seen.zoom);
      specks.add(seen.x + across * rx, up, seen.y + across * ry, (band * 1.6) / seen.zoom, BANDS[n], much * 0.34);
    }
  }
}
