/**
 * @file One area losing its clouds: the clouds leave in a ring, the colour comes back under them, what is small comes out of
 * hiding, and golden specks rise where it happens. Everything follows from the seconds since the wind rose.
 */
import { rnd } from '../../core/world/noise.js';
import { N, TILES, xyOf } from '../../shared/iso.js';
import { BLOW_SECONDS, CALM_SECONDS, SHAPES, SIZES, createWind } from './clouds.js';
import { CLOUD, HALF_MIST, MIST } from './mist.js';

const ROWS = [MIST, HALF_MIST, 0];
/** Specks rise from so many of the tiles that get their colour back. */
const SPECKS = 0.2;
/** Deep enough to be seen against white cloud. */
const GOLD = [[1, 0.74, 0.1], [1, 0.74, 0.1], [1, 0.42, 0.62], [0.24, 0.66, 1]];
const RISE = 1.4;
/** Before the first cloud leaves, so many stars whirl up round the middle, for so many seconds. */
const WHIRL = 72;
const WHIRL_SECONDS = 2.8;
/** The squares of a star with four points: how far across the screen and up, and how big, beside the middle one. */
const ARMS = [[0, 0, 1], ...[[1, 0], [-1, 0], [0, 1], [0, -1]].flatMap(([a, u]) => [[a * 1.5, u * 1.5, 0.55], [a * 2.4, u * 2.4, 0.3]])];
/** The biggest middle square of a star, in pixels at the nearest zoom. */
const STAR = 11;

/** A star into `sparks` from `at`. @returns {number} where the next one goes */
function twinkle(sparks, at, x, height, y, size, colour) {
  if (at + ARMS.length * 8 > sparks.length) return at;
  const reach = size / 32;
  for (const [across, up, share] of ARMS) {
    sparks[at] = x + (across * reach) / 2;
    sparks[at + 1] = height + up * reach;
    sparks[at + 2] = y - (across * reach) / 2;
    sparks[at + 3] = size * share;
    sparks.set(colour, at + 4);
    sparks[at + 7] = 1;
    at += 8;
  }
  return at;
}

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
        painter.put(id, into.x, into.h, into.y, -0.8, 8 | (into.sheer ? 16 : 0), CLOUD);
      }
    },
    /**
     * The specks of this moment into `sparks` from `at`, eight numbers each: x, height, y, size, red, green, blue, how much.
     * @param {number} time @param {Float32Array} sparks @param {number} at @returns {number} where the next one goes
     */
    specks(time, sparks, at) {
      if (calm) return at;
      // The wind rises: stars whirl round the middle, wider and higher, before anything else moves.
      for (let i = 0; i < WHIRL; i++) {
        const age = (time - (i / WHIRL) * 0.9) / (WHIRL_SECONDS - 0.9);
        if (age < 0 || age > 1) continue;
        const angle = i * 2.4 + time * 2.6;
        const out = 2.2 + (i % 4) * 0.6 + age * 2.4;
        const size = Math.sin(age * Math.PI) * STAR;
        at = twinkle(sparks, at, middle[0] + Math.cos(angle) * out, age * 3.6 + (i % 3) * 0.2, middle[1] + Math.sin(angle) * out, size, GOLD[i % 4]);
      }
      for (const speck of specks) {
        const age = (time - speck.at) / RISE;
        if (age < 0 || age > 1) continue;
        const [x, y] = xyOf(speck.tile);
        const sway = Math.sin(age * 5 + speck.tile) * 0.12;
        const size = Math.sin(age * Math.PI) * STAR;
        const height = 0.3 + age * (1.1 + rnd(speck.tile, 6));
        at = twinkle(sparks, at, x + rnd(speck.tile, 5) + sway, height, Math.min(N, y + rnd(speck.tile, 7) - sway), size, speck.colour);
      }
      return at;
    },
  };
}
