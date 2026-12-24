/**
 * @file The clouds over the areas that are closed: where they hang, which way they leave and when, and the colour that comes
 * back under them. Everything is a function of the time since the wind rose, so the same moment always looks the same.
 */
import { rnd } from '../../core/world/noise.js';
import { N, tileOf } from '../../shared/iso.js';

/** Tiles between the middles of the clouds. */
const APART = 2;
/** How far a cloud may hang over the sea, in tiles, so that the coast still shows its shape. */
const SHORE = 2;

/** The shapes of the clouds, in art/models/land/cloud.js. */
export const SHAPES = ['cloud', 'cloud-two', 'cloud-three'];
/** Each shape in three sizes: the pictures of a cloud that drifts apart. */
export const SIZES = ['e', 'm', 's'];

const onLand = (world, x, y) => {
  for (let b = -SHORE; b <= SHORE; b++) {
    for (let a = -SHORE; a <= SHORE; a++) {
      const u = x + a;
      const v = y + b;
      if (u >= 0 && v >= 0 && u < N && v < N && world.ground[tileOf(u, v)]) return true;
    }
  }
  return false;
};

const areaAt = (world, x, y) => world.area[tileOf(Math.max(0, Math.min(N - 1, x)), Math.max(0, Math.min(N - 1, y)))];

/** @typedef {{ x: number, h: number, y: number, shape: number, size: number, area: number, seed: number }} Cloud */

/** All clouds of the island, one for every second tile with land under or near it. Always the same. */
export function cloudsOf(world) {
  const clouds = /** @type {Cloud[]} */ ([]);
  for (let gy = -1; gy <= N; gy += APART) {
    for (let gx = -1; gx <= N; gx += APART) {
      if (!onLand(world, gx, gy)) continue;
      const r = (s) => rnd(gx + 9, gy + 9, s);
      const x = gx + 0.5 + (r(6) - 0.5) * 0.9;
      const y = gy + 0.5 + (r(7) - 0.5) * 0.9;
      const inland = onLand(world, gx + SHORE, gy) && onLand(world, gx - SHORE, gy) && onLand(world, gx, gy + SHORE)
        && onLand(world, gx, gy - SHORE);
      clouds.push({
        x, y, h: (inland ? 0.9 : 0.6) + r(5) * 0.9, shape: Math.floor(r(8) * SHAPES.length),
        size: inland && r(9) > 0.25 ? 0 : 1, area: areaAt(world, Math.floor(x), Math.floor(y)), seed: r(10),
      });
    }
  }
  return clouds;
}

/** Seconds until the last wisp has gone, and the same in calm motion. */
export const BLOW_SECONDS = 9;
export const CALM_SECONDS = 6;
/** Seconds of stirring before the first cloud leaves. */
const STIR = 1.2;
/** Seconds the ring takes from the middle to the farthest cloud. */
const SPREAD = 4.4;
/** Seconds for one cloud to drift away and be gone. */
const LEAVE = 2.8;

const ease = (k) => k * k * (3 - 2 * k);

/**
 * The wind that takes the clouds of one area: it goes out from `middle` in a ring.
 * @param {[number, number]} middle @param {number} far the farthest tile or cloud of the area from there
 */
export function createWind(middle, far) {
  /** When the ring reaches a place, in seconds after the start. */
  const reaches = (x, y, seed = 0) => STIR + (Math.hypot(x - middle[0], y - middle[1]) / far) * SPREAD + seed * 0.45;
  return {
    reaches,
    /**
     * One cloud at `time` seconds after the start: `into` gets x, height, y, size (0 to 2) and whether it is half away.
     * @param {Cloud} cloud @returns {boolean} false when it has gone
     */
    cloud(cloud, time, calm, into) {
      const gone = (time - reaches(cloud.x, cloud.y, cloud.seed)) / LEAVE;
      into.x = cloud.x;
      into.y = cloud.y;
      into.h = cloud.h;
      into.size = cloud.size;
      into.sheer = false;
      if (calm) {
        into.sheer = gone > 0;
        into.size = gone > 0.4 ? Math.min(2, cloud.size + 1) : cloud.size;
        return gone < 0.8;
      }
      // Before it leaves it stirs: a swell that goes out ahead of the ring.
      const stir = time - reaches(cloud.x, cloud.y) + 1.1;
      if (stir > 0 && gone <= 0) into.h += Math.sin(Math.min(1, stir / 1.1) * Math.PI) * 0.16;
      if (gone <= 0) return true;
      if (gone >= 1) return false;
      const dx = cloud.x - middle[0];
      const dy = cloud.y - middle[1];
      const length = Math.hypot(dx, dy) || 1;
      const out = ease(gone) * 0.5 + gone * gone * 0.5;
      // Away from the middle, a little to the right of the screen with the wind, and up.
      into.x += (dx / length) * out * 5 + out * 2.2;
      into.y += (dy / length) * out * 5 - out * 2.2;
      into.h += out * out * 4;
      into.size = Math.min(2, cloud.size + (gone > 0.62 ? 2 : gone > 0.32 ? 1 : 0));
      into.sheer = gone > 0.72;
      return true;
    },
    /** How far the colour has come back at a place: 0 misty, 1 half, 2 all. */
    clear(x, y, time, calm) {
      const since = time - reaches(x, y) - (calm ? 0 : 0.5);
      return since < 0 ? 0 : since < 0.7 ? 1 : 2;
    },
  };
}
