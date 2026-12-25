/**
 * @file The clouds over the areas that are closed: where they hang, which way they leave and when, and the colour that comes
 * back under them. Everything is a function of the time since the wind rose, so the same moment always looks the same.
 */
import { rnd } from '../../core/world/noise.js';
import { turnDir } from '../../shared/catalog/facing.js';
import { HEIGHT_PX, N, TILE_H, TILE_W, tileOf, toPixel } from '../../shared/iso.js';

/** Tiles between the middles of the clouds. */
const APART = 3;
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

/** All clouds of the island, one for every third tile with land under or near it. Always the same. */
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

/**
 * The heads that have to show: where one is beside the middle of her ride, and how high she reaches, in tiles. The
 * elephant lies on her belly, so her head is low (art/models/giants/). The other giants are tall enough.
 */
const HEADS = { elephant: { x: -0.45, y: 1.0, top: 2.7 } };
/** Of a head, this much below its top stays free, and so many pixels to either side of its middle. */
const FACE = 2.5;
const WIDE = 75;
/** For each size of a cloud: half its width and how far it reaches above where it hangs, in pixels at the nearest zoom. */
const REACH = [[70, 88], [46, 58], [27, 34]];
/** The lowest that a cloud hangs to make room. */
const LOWEST = 0.15;

/**
 * Lowers, shrinks or takes away the clouds that hang before the face of a sleeping giant.
 * @param {Cloud[]} clouds @param {{ kind: string, x: number, y: number }[]} giants where they lie
 * @returns {Cloud[]}
 */
export function makeRoom(clouds, giants) {
  const faces = giants.filter((giant) => HEADS[giant.kind]).map((giant) => {
    const head = HEADS[giant.kind];
    const x = giant.x + head.x;
    const y = giant.y + head.y;
    return { across: toPixel(x, y)[0], low: toPixel(x, y, head.top - FACE)[1], back: x + y - 1.5 };
  });
  return clouds.flatMap((cloud) => {
    let kept = cloud;
    for (const face of faces) {
      const [across, ground] = toPixel(kept.x, kept.y);
      for (let size = kept.size; ; size++) {
        if (size >= REACH.length) return [];
        const [half, above] = REACH[size];
        if (kept.x + kept.y < face.back || Math.abs(across - face.across) > half + WIDE) break;
        const most = (ground - above - face.low) / HEIGHT_PX;
        if (most >= LOWEST) {
          kept = { ...kept, size, h: Math.min(kept.h, most) };
          break;
        }
      }
    }
    return [kept];
  });
}

/** How far into the closed land a cloud may give way in a turned view, in tiles towards who looks. */
const BACK = [0, 1, 2, 3];
const SEA = N / 2;

/** A place of the island as it is seen after `side` quarters of the view, and back with `4 - side`. */
const turned = (x, y, side) => {
  const [u, v] = turnDir([x - SEA, y - SEA], side % 4);
  return [u + SEA, v + SEA];
};

/**
 * For every column of tiles down the screen (u - v) and every depth (u + v): the depth of the nearest open tile of that
 * column that lies behind it, -1000 for none.
 */
function openBehind(open, side) {
  const rows = 2 * N + 1;
  const best = new Int16Array(rows * rows).fill(-1000);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      if (!open(x, y)) continue;
      const [u, v] = turned(x + 0.5, y + 0.5, side);
      const column = Math.round(u - v) + N;
      const depth = Math.round(u + v);
      best[column * rows + depth] = depth;
    }
  }
  for (let column = 0; column < rows; column++) {
    for (let depth = 1; depth < rows; depth++) best[column * rows + depth] = Math.max(best[column * rows + depth], best[column * rows + depth - 1]);
  }
  /** The depth of the open tile nearest to who looks, behind `depth`, among the columns from `left` to `right`. */
  return (left, right, depth) => {
    let found = -1000;
    const at = Math.max(0, Math.min(rows - 1, Math.floor(depth)));
    for (let column = Math.max(-N, left); column <= Math.min(N, right); column++) found = Math.max(found, best[(column + N) * rows + at]);
    return found;
  };
}

/**
 * No cloud covers any of the open land, seen from any side: what stands there is seen and can be tapped. A cloud that
 * would hang before it hangs lower, is smaller, or gives way into the closed land; where none of that helps it is left out.
 * @param {Cloud[]} clouds @param {(x: number, y: number) => boolean} open is this tile open land?
 * @param {number} side how far the view is turned, 0 to 3 quarters
 * @returns {Cloud[]}
 */
export function clearView(clouds, open, side) {
  const behind = openBehind(open, side);
  /** The cloud at this place as it is seen and of this size, or null when it would cover open land there. */
  const fits = (cloud, u, v, size) => {
    const [across, ground] = toPixel(u, v);
    const [half, above] = REACH[size];
    // A tile reaches half a tile to either side of its middle, and half its height below it.
    const wide = half + TILE_W / 2;
    const depth = behind(Math.ceil((across - wide) / (TILE_W / 2)), Math.floor((across + wide) / (TILE_W / 2)), u + v + 1);
    const most = (ground - above - ((depth + 1) * TILE_H) / 2) / HEIGHT_PX;
    if (most < LOWEST) return null;
    const [x, y] = turned(u, v, 4 - side);
    return { ...cloud, x, y, size, h: Math.min(cloud.h, most) };
  };
  return clouds.flatMap((cloud) => {
    const [u, v] = turned(cloud.x, cloud.y, side);
    for (const back of BACK) {
      for (let size = cloud.size; size < REACH.length; size++) {
        const kept = fits(cloud, u + back, v + back, size);
        // One that hangs free where and how it was stays the very same, to the last bit.
        if (kept) return [!back && size === cloud.size && kept.h === cloud.h ? cloud : kept];
      }
    }
    return [];
  });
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
      if (stir > 0 && gone <= 0) into.h += Math.sin(Math.min(1, stir / 1.1) * Math.PI) * 0.42;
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
