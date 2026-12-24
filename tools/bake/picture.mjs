/** @file One picture of a posed model at one size: a flat colour, a direction and a depth for each pixel, and ink. */
import { codeOf, CODE_INK, INNER, numberOf, OUTLINE } from './colours.mjs';
import { newTarget, rasterise } from './raster.mjs';
import { FLOOR, LAMP } from './triangles.mjs';
import { depthByte, nearness, screenX, screenY, SIZES, SS } from './view.mjs';
import { CODE_LAMP, ROLES } from '../../src/shared/palette.js';

/** Where every corner comes on the screen, in pixels of the large size, and how near it is. */
export function project({ position }) {
  const out = new Float64Array(position.length);
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i], height = position[i + 1], y = position[i + 2];
    out[i] = screenX(x, y);
    out[i + 1] = screenY(x, height, y);
    out[i + 2] = nearness(x, height, y);
  }
  return out;
}

/** The box round the triangles that are wanted, at zoom `z`, with three pixels to spare. */
export function frameOf(screen, wanted, z) {
  let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
  for (let i = 0; i < screen.length; i += 3) {
    if (!wanted((i / 9) | 0)) continue;
    left = Math.min(left, screen[i]);
    right = Math.max(right, screen[i]);
    top = Math.min(top, screen[i + 1]);
    bottom = Math.max(bottom, screen[i + 1]);
  }
  if (left > right) return { x0: 0, y0: 0, width: 1, height: 1 };
  const x0 = Math.floor(left * z) - 3, y0 = Math.floor(top * z) - 3;
  return { x0, y0, width: Math.ceil(right * z) + 3 - x0, height: Math.ceil(bottom * z) + 3 - y0 };
}

/** The corners in the samples of a frame. */
export function sampled(screen, frame, z, ss) {
  const out = new Float64Array(screen.length);
  for (let i = 0; i < screen.length; i += 3) {
    out[i] = (screen[i] * z - frame.x0) * ss;
    out[i + 1] = (screen[i + 1] * z - frame.y0) * ss;
    out[i + 2] = screen[i + 2];
  }
  return out;
}

/** What the samples of one pixel add up to. */
function gather(mesh, target, x, y, sums) {
  sums.fill(0);
  sums.roles.clear();
  const { position, normal, colour, slot, flags } = mesh;
  for (let v = 0; v < SS; v++) {
    for (let u = 0; u < SS; u++) {
      const i = (y * SS + v) * target.width + x * SS + u;
      const t = target.hit[i];
      if (t < 0) continue;
      const a = target.bary[i * 2], b = target.bary[i * 2 + 1], c = 1 - a - b;
      const o = t * 9;
      const mix = (from, k) => a * from[o + k] + b * from[o + 3 + k] + c * from[o + 6 + k];
      sums[0]++;
      if (flags[t] & LAMP) {
        sums[1]++;
        for (let k = 0; k < 3; k++) sums[10 + k] += mix(colour, k);
      }
      sums[2] += depthByte(mix(position, 0), mix(position, 2));
      for (let k = 0; k < 3; k++) sums[3 + k] += mix(normal, k);
      if (slot[t]) sums.roles.set(slot[t], (sums.roles.get(slot[t]) ?? 0) + 1);
      else {
        sums[6]++;
        for (let k = 0; k < 3; k++) sums[7 + k] += mix(colour, k);
      }
    }
  }
}

function resolve(mesh, target, width, height, need, share) {
  const data = new Uint8Array(width * height * 3);
  const sums = Object.assign(new Float64Array(13), { roles: new Map() });
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      gather(mesh, target, x, y, sums);
      const [count, lamps, depth, nx, ny, nz, plain, r, g, b] = sums;
      if (count < need) continue;
      let number;
      if ((count - plain) * 2 >= count && ROLES.length) number = [...sums.roles].sort((p, q) => q[1] - p[1] || p[0] - q[0])[0][0];
      else number = numberOf(r / plain, g / plain, b / plain);
      // A small bulb still shines from far off; its pixel has the colour of the bulb, not of what is round it.
      const lamp = lamps * share > count;
      if (lamp) number = numberOf(sums[10] / lamps, sums[11] / lamps, sums[12] / lamps);
      const i = (y * width + x) * 3;
      data[i] = number;
      data[i + 1] = lamp ? CODE_LAMP : codeOf(nx, ny, nz);
      data[i + 2] = Math.round(depth / count);
    }
  }
  return data;
}

const SIDES = [[0, 1], [1, 0], [-1, 0], [0, -1]];

/**
 * A line of one pixel round the figure, and a softer one inside it where a part lies over another by more than `step`
 * in depth. A floor has no line inside.
 */
function ink(data, width, height, step, inside) {
  const solid = (x, y) => x >= 0 && y >= 0 && x < width && y < height && data[(y * width + x) * 3] > 0;
  const put = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 3;
      if (!solid(x, y)) {
        const side = SIDES.find(([a, b]) => solid(x + a, y + b));
        if (!side) continue;
        const j = ((y + side[1]) * width + x + side[0]) * 3;
        put.push([i, OUTLINE[data[j]], data[j + 2]]);
      } else if (inside) {
        const over = SIDES.some(([a, b]) => solid(x + a, y + b) && data[((y + b) * width + x + a) * 3 + 2] - data[i + 2] > step);
        if (over) put.push([i, INNER[data[i]], data[i + 2]]);
      }
    }
  }
  for (const [i, number, depth] of put) data.set([number, CODE_INK, depth], i);
}

/**
 * @param mesh from `takeApart`
 * @param {number[]} screen from `project`
 * @param {number} level 0, 1 or 2 for 64, 32 or 16 pixels a tile
 * @param {{ floor?: boolean }} how `floor`: only the flat part that others stand on, else all but it
 * @returns {{ width: number, height: number, ax: number, ay: number, data: Uint8Array }}
 */
export function picture(mesh, screen, level, { floor = false } = {}) {
  const z = SIZES[level];
  const wanted = (t) => !!(mesh.flags[t] & FLOOR) === floor;
  const frame = frameOf(screen, wanted, z);
  const target = newTarget(frame.width * SS, frame.height * SS);
  rasterise(sampled(screen, frame, z, SS), target, wanted);
  const need = SS * SS * (level ? 0.38 : 0.45);
  const data = resolve(mesh, target, frame.width, frame.height, need, level ? 4 : 2);
  if (level < 2) ink(data, frame.width, frame.height, level ? 7 : 4, !floor);
  return { width: frame.width, height: frame.height, ax: -frame.x0, ay: -frame.y0, data };
}
