/**
 * @file One area losing its clouds: the clouds leave in a ring, the colour comes back under them, what is small comes out of
 * hiding, and golden specks rise where it happens. Everything follows from the seconds since the wind rose.
 */
import { rnd } from '../../core/world/noise.js';
import { N, TILES, xyOf } from '../../shared/iso.js';
import { BLOW_SECONDS, CALM_SECONDS, SHAPES, SIZES, createWind } from './clouds.js';
import { HALF_MIST, MIST } from './mist.js';

const ROWS = [MIST, HALF_MIST, 0];
/** Specks rise from so many of the tiles that get their colour back. */
const SPECKS = 0.1;
const GOLD = [[1, 0.84, 0.3], [1, 0.97, 0.82], [1, 0.62, 0.7], [0.66, 0.9, 1]];
const RISE = 1.3;

/**
 * @param {Object} of
 * @param {any} of.world @param {number} of.area @param {[number, number]} of.middle where the wind rises
 * @param {import('./clouds.js').Cloud[]} of.clouds those of the area
 * @param {{ tile: number, kind: string, x: number, y: number, until?: number }[]} of.grows what grows in the area
 * @param {boolean} of.calm
 */
export function createBlow({ world, area, middle, clouds, grows, calm }) {
  const tiles = [];
  for (let tile = 0; tile < TILES; tile++) if (world.area[tile] === area) tiles.push(tile);
  const centre = (tile) => {
    const [x, y] = xyOf(tile);
    return [x + 0.5, y + 0.5];
  };
  let far = 1;
  for (const [x, y] of clouds.map((cloud) => [cloud.x, cloud.y])) far = Math.max(far, Math.hypot(x - middle[0], y - middle[1]));
  const wind = createWind(middle, far);
  const specks = tiles.filter((tile) => world.ground[tile] && rnd(tile, 3) < SPECKS)
    .map((tile) => ({ tile, at: wind.reaches(...centre(tile)) + (calm ? 0 : 0.5), colour: GOLD[Math.floor(rnd(tile, 4) * GOLD.length)] }));
  const into = { x: 0, h: 0, y: 0, size: 0, sheer: false };
  /** How far the colour has come back on each tile of the area: 0, 1 or 2. */
  const clear = new Uint8Array(TILES);

  return {
    area,
    calm,
    seconds: calm ? CALM_SECONDS : BLOW_SECONDS,
    grows,
    /** The row of colours of a tile of the area. @param {number} tile */
    row: (tile) => ROWS[clear[tile]],
    /** True where the colour has come back at all. @param {number} tile */
    shows: (tile) => clear[tile] > 0,
    /** Brings the colours to `time`. @returns {boolean} true when a tile changed, so that the map has to be sent again */
    step(time) {
      let changed = false;
      for (const tile of tiles) {
        const now = time >= (calm ? CALM_SECONDS : BLOW_SECONDS) - 0.1 ? 2 : wind.clear(...centre(tile), time, calm);
        if (now !== clear[tile]) {
          clear[tile] = now;
          changed = true;
        }
      }
      return changed;
    },
    /** The clouds that are still there. @param {number} time @param {import('../../contracts.js').Painter} painter */
    put(time, painter) {
      for (const cloud of clouds) {
        if (!wind.cloud(cloud, time, calm, into)) continue;
        const id = painter.id(SHAPES[cloud.shape], SIZES[into.size]);
        painter.put(id, into.x, into.h, into.y, -0.8, 8 | (into.sheer ? 16 : 0), 0);
      }
    },
    /**
     * The specks of this moment, eight numbers each into `sparks` from `at`: x, height, y, size, red, green, blue, how much.
     * @param {number} time @param {Float32Array} sparks @param {number} at @returns {number} where the next one goes
     */
    specks(time, sparks, at) {
      if (calm) return at;
      for (const speck of specks) {
        const age = (time - speck.at) / RISE;
        if (age < 0 || age > 1 || at + 8 > sparks.length) continue;
        const [x, y] = xyOf(speck.tile);
        const sway = Math.sin(age * 5 + speck.tile) * 0.12;
        sparks[at] = x + rnd(speck.tile, 5) + sway;
        sparks[at + 1] = 0.15 + age * (0.8 + rnd(speck.tile, 6));
        sparks[at + 2] = Math.min(N, y + rnd(speck.tile, 7) - sway);
        sparks[at + 3] = age < 0.2 || age > 0.75 ? 3 : 5;
        sparks.set(speck.colour, at + 4);
        sparks[at + 7] = 1;
        at += 8;
      }
      return at;
    },
  };
}
