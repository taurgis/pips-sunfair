/**
 * @file The picture behind the start screen while there is no last picture of the park: sky, sea and the island in
 * the pixels of the game. The first visit shows the empty island at sunrise, later visits a park with its lamps on
 * in the evening. Pure: it takes sizes in whole art pixels and gives colours back. `paintScene` is a generator that
 * stops every few rows, so that no frame has to wait for the whole.
 */
import { Layer, bayer, mix, noise, shade } from './pixels.js';
import { carousel, caterpillar, stall, teacups, wheel } from './rides.js';
import { bulbString, bush, flowers, gate, lamp, rock, shadow, sleeper, tree } from './scenery.js';

/** Tiles of the island from a corner to the next, and the size of a tile on the screen. */
const N = 11;
const HALF_W = 12;
const HALF_H = 6;
/**
 * What the island and what stands on it take, from the middle of its back corner. Its round corners make it
 * narrower than its tiles.
 */
export const ISLAND = Object.freeze({ width: (N * HALF_W * 2) - 28, up: 36, down: (N * HALF_H * 2) + 14 });

/** @typedef {'sunrise'|'evening'} Mood */

const MOODS = {
  sunrise: {
    sky: [0x6fb4e8, 0xa9daf2, 0xf7e3c6, 0xffc98a], sea: [0xf2c6a0, 0x63b9cf, 0x2b86ae], glint: 0xfff4d8,
    ambient: [1.05, 0.98, 0.93], warm: [0.1, 0.06, 0], halo: 0xfff0b8, stars: 0, cloud: 0xfff1e4,
  },
  evening: {
    sky: [0x1e2456, 0x3d3f83, 0x9a5f95, 0xf59a6d], sea: [0xb8688a, 0x46508f, 0x1b2a58], glint: 0xffc9a0,
    ambient: [0.6, 0.56, 0.82], warm: [1.05, 0.66, 0.2], halo: 0xffb35c, stars: 90, cloud: 0xc47f9e,
  },
};

/** Where a point of the island lies on the screen: `u` to the right and down, `v` to the left and down. */
const at = (origin, u, v) => [origin.x + ((u - v) * HALF_W), origin.y + ((u + v) * HALF_H)];

/** How far a point is inside the island with its round corners; below 0 is the sea. */
function inside(u, v) {
  const round = 2.2;
  const du = Math.max(Math.abs(u - (N / 2)) - ((N / 2) - round), 0);
  const dv = Math.max(Math.abs(v - (N / 2)) - ((N / 2) - round), 0);
  if (du && dv) return round - Math.hypot(du, dv);
  return Math.min(u, v, N - u, N - v);
}

/** Two ways across the island, to the gate at the front left. */
const onPath = (u, v) => (Math.abs(u - 5.4) < 0.55 && v > 2.4) || (Math.abs(v - 5.2) < 0.55 && u > 2 && u < 9.6);

/** The colour of the ground at a pixel, or -1 where there is sea. */
function ground(x, y, origin) {
  const across = (x - origin.x) / HALF_W;
  const down = (y - origin.y) / HALF_H;
  const u = (down + across) / 2;
  const v = (down - across) / 2;
  const depth = inside(u, v);
  if (depth < 0) return -1;
  if (depth < 0.55 + (noise(x >> 2, y >> 1, 1) * 0.3)) return noise(x, y, 2) > 0.85 ? 0xe9c98a : 0xf4dca4;
  if (onPath(u, v)) {
    const stone = noise((x + (y >> 1)) >> 2, y >> 1, 5);
    const joint = ((x + (y >> 1)) % 4 === 0) || (y % 4 === 0 && stone > 0.4);
    return joint ? 0xc98c80 : mix(0xe8a99a, 0xf6c3ae, stone);
  }
  const lawn = (Math.floor(u) + Math.floor(v)) % 2 ? 0x76b84e : 0x7fc054;
  const speck = noise(x, y, 6);
  if (speck > 0.93) return 0x97d266;
  return speck < 0.06 ? 0x5f9f44 : lawn;
}

/** The island itself: the ground, the rock under its front edges and the foam round its foot. */
function* land(board, origin) {
  const left = Math.max(0, Math.floor(origin.x - (N * HALF_W) - 4));
  const right = Math.min(board.width, Math.ceil(origin.x + (N * HALF_W) + 4));
  const low = Math.min(board.height, Math.ceil(origin.y + (N * HALF_H * 2) + 16));
  for (let x = left; x < right; x++) {
    if (x % 12 === 0) yield;
    let under = 99;
    for (let y = Math.max(0, Math.floor(origin.y)); y < low; y++) {
      const colour = ground(x, y, origin);
      if (colour !== -1) {
        under = 0;
        board.set(x, y, colour);
        continue;
      }
      under += 1;
      if (under <= 9) {
        const stripe = noise(x >> 2, 0, 9);
        const rockColour = under <= 2 ? 0xd9a86a : mix(0xa66d4c, 0x6f4a46, (under / 9) + (stripe * 0.4) - 0.2);
        board.set(x, y, x > origin.x ? shade(rockColour, -0.14) : rockColour);
      } else if (under <= 13 && noise(x >> 2, under, 10) > (under - 10) * 0.22) board.set(x, y, 0xe8fbff);
    }
  }
}

/** The park of an evening: every ride of the first days, the wheel at the back. */
function park(board, origin, lamps) {
  const put = (u, v) => at(origin, u, v);
  for (const [u, v, rx] of [[2.4, 2.4, 26], [2.6, 7, 30], [8, 2.6, 30], [8.1, 7.6, 32]]) shadow(board, ...put(u, v), rx, 11);
  tree(board, ...put(1.0, 4.4), 'pine', 1);
  tree(board, ...put(4.6, 0.9), 'round', 1);
  tree(board, ...put(1.0, 6.0), 'round', 0);
  wheel(board, ...put(2.4, 2.4), lamps);
  tree(board, ...put(6.6, 0.8), 'pink', 0);
  lamp(board, ...put(4.6, 4.4), lamps);
  lamp(board, ...put(6.2, 4.4), lamps);
  tree(board, ...put(9.9, 1.0), 'pine', 0);
  tree(board, ...put(1.0, 9.6), 'pink', 1);
  teacups(board, ...put(7.9, 2.6), lamps);
  carousel(board, ...put(2.6, 6.9), lamps);
  stall(board, ...put(10.3, 5.9), 0x2f9fd0, false, lamps);
  tree(board, ...put(10.1, 2.6), 'round', 0);
  lamp(board, ...put(4.6, 6.2), lamps);
  caterpillar(board, ...put(8.1, 7.6), lamps);
  stall(board, ...put(3.4, 9.9), 0xe4545a, true, lamps);
  gate(board, ...put(5.4, 10.7), lamps);
  bush(board, ...put(10.3, 8.0));
  bush(board, ...put(1.6, 10.2));
  tree(board, ...put(10.4, 9.9), 'round', 0);
  bush(board, ...put(8.4, 10.3));
  const post = (u, v) => {
    const [x, y] = put(u, v);
    return [x, y - 15];
  };
  lamp(board, ...put(6.3, 8.9), lamps);
  lamp(board, ...put(10.3, 7.2), lamps);
  bulbString(board, ...post(6.3, 8.9), ...post(10.3, 7.2));
  bulbString(board, ...post(4.6, 4.4), ...post(6.2, 4.4));
}

/** The island before anything is built: the gate, some green, and the giant asleep under the far cloud. */
function empty(board, origin, lamps) {
  const put = (u, v) => at(origin, u, v);
  for (const [u, v] of [[8.6, 2.4], [9.8, 6.8], [2.4, 8.4], [8.4, 9.8]]) shadow(board, ...put(u + 0.6, v - 0.2), 16, 5);
  for (const [k, [u, v]] of [[7, 3.6], [8.6, 6.4], [3.4, 7.4], [7.4, 8.6], [2.2, 6]].entries()) flowers(board, ...put(u, v), k);
  sleeper(board, ...put(2.6, 2.6));
  tree(board, ...put(8.4, 1.2), 'round', 1);
  tree(board, ...put(9.8, 2.2), 'pine', 1);
  tree(board, ...put(10.0, 4.0), 'round', 0);
  tree(board, ...put(1.2, 8.2), 'pine', 0);
  tree(board, ...put(2.2, 9.4), 'round', 1);
  bush(board, ...put(8.8, 3.6));
  rock(board, ...put(10.0, 7.6));
  lamp(board, ...put(4.6, 8.4), lamps);
  gate(board, ...put(5.4, 10.7), lamps);
  tree(board, ...put(9.8, 9.4), 'pink', 0);
  rock(board, ...put(7.2, 10.2));
}

/** A colour of the sky or the sea, `k` from 0 to 1 down the list, in dithered steps. */
function band(colours, k, x, y) {
  const steps = 30;
  const stepped = Math.floor((Math.max(0, Math.min(1, k)) * steps) + bayer(x, y)) / steps;
  const place = Math.min(0.999, stepped) * (colours.length - 1);
  const i = Math.floor(place);
  return mix(colours[i], colours[i + 1], place - i);
}

/** Sky down to `horizon` and sea below it, with stars or glints and a glow round the sun. */
function* backdrop(out, width, height, horizon, sun, mood) {
  for (let y = 0; y < height; y++) {
    if (y % 8 === 0) yield;
    const sea = y >= horizon;
    const k = sea ? (y - horizon) / Math.max(1, height - horizon) : y / Math.max(1, horizon);
    for (let x = 0; x < width; x++) {
      let colour = band(sea ? mood.sea : mood.sky, k, x, y);
      if (sea) {
        const every = y - horizon < 24 ? 2 : 4;
        const run = (x + Math.floor(noise(0, y, 11) * 40)) >> 3;
        const near = sun && Math.abs(x - sun.x) < sun.r * 0.7;
        if (y % every === 0 && noise(run, y, 12) > (near ? 0.55 : 0.9)) colour = mix(colour, mood.glint, near ? 0.7 : 0.35);
        if (y === Math.round(horizon)) colour = mix(colour, mood.glint, 0.5);
      }
      if (sun && !sea) {
        const d = Math.hypot(x - sun.x, y - sun.y) / sun.r;
        // Rings of light round the sun, each a step fainter.
        const glow = Math.floor((Math.max(0, 2.1 - d) * 3) + bayer(x, y)) / 6;
        if (glow > 0) colour = mix(colour, mood.halo, Math.min(0.85, glow * 0.75));
      }
      out[(y * width) + x] = colour;
    }
  }
  for (let n = 0; n < mood.stars; n++) {
    const x = Math.floor(noise(n, 1, 13) * width);
    const y = Math.floor(noise(n, 2, 13) * horizon * 0.62);
    out[(y * width) + x] = mix(out[(y * width) + x], 0xfffbf1, 0.4 + (noise(n, 3, 13) * 0.6));
  }
  // Long low clouds over the horizon.
  for (const [fx, up, half] of [[0.12, 9, 26], [0.83, 15, 34], [0.6, 5, 20]]) {
    const cy = Math.round(horizon - up);
    for (let j = -3; j <= 2; j++) {
      const reach = Math.round(half * (1 - (Math.abs(j) / 4)));
      for (let i = -reach; i <= reach; i++) {
        const x = Math.round(width * fx) + i + (j * 3);
        if (x >= 0 && x < width && cy + j >= 0 && cy + j < height) out[((cy + j) * width) + x] = mix(out[((cy + j) * width) + x], mood.cloud, 0.55);
      }
    }
  }
}

/** How bright the lamps make each pixel, 0 to 1, stronger near a lamp. */
function lampLight(width, height, lamps) {
  const light = new Float32Array(width * height);
  for (const { x, y, r } of lamps) {
    for (let j = Math.max(0, Math.floor(y - (r / 2))); j < Math.min(height, y + (r / 2)); j++) {
      for (let i = Math.max(0, Math.floor(x - r)); i < Math.min(width, x + r); i++) {
        const d = Math.hypot(i - x, (j - y) * 2) / r;
        if (d < 1) light[(j * width) + i] = Math.min(1, light[(j * width) + i] + ((1 - d) * (1 - d)));
      }
    }
  }
  return light;
}

/** Lay the island over sky and sea in the light of the hour. */
function* compose(out, board, lamps, mood, evening) {
  const { width, height, pixels, glow } = board;
  const light = evening ? lampLight(width, height, lamps) : null;
  const [ar, ag, ab] = mood.ambient;
  const [wr, wg, wb] = mood.warm;
  for (let y = 0; y < height; y++) {
    if (y % 24 === 0) yield;
    for (let x = 0; x < width; x++) {
      const i = (y * width) + x;
      const colour = pixels[i];
      if (colour === -1) continue;
      if (glow[i]) {
        out[i] = colour;
        continue;
      }
      // In four steps, dithered, so that lamp light stays pixels.
      const lit = light ? Math.floor((light[i] * 4) + bayer(x, y)) / 4 : 0.5;
      const r = Math.min(255, (colour >> 16) * (ar + (wr * lit)));
      const g = Math.min(255, ((colour >> 8) & 255) * (ag + (wg * lit)));
      const b = Math.min(255, (colour & 255) * (ab + (wb * lit)));
      out[i] = ((r | 0) << 16) | ((g | 0) << 8) | (b | 0);
    }
  }
}

/**
 * @param {{ width: number, height: number, origin: { x: number, y: number }, sun?: { x: number, y: number, r: number }, mood: Mood }} scene
 *   all in art pixels. `origin`: the back corner of the island. `sun`: where Pip stands as the sun.
 * @yields {void} between two parts, so that the screen can go on
 * @returns {Generator<void, { rgba: Uint8ClampedArray, lamps: { x: number, y: number, r: number }[] }>}
 */
export function* paintScene({ width, height, origin, sun, mood: name }) {
  const mood = MOODS[name];
  const horizon = Math.round(origin.y - 6);
  const out = new Int32Array(width * height);
  yield* backdrop(out, width, height, horizon, sun, mood);
  const board = new Layer(width, height);
  yield* land(board, origin);
  yield;
  const lamps = [];
  if (name === 'evening') park(board, origin, lamps);
  else empty(board, origin, lamps);
  yield;
  yield* compose(out, board, lamps, mood, name === 'evening');
  const rgba = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < out.length; i++) {
    if (i % 16384 === 0) yield;
    rgba[i * 4] = out[i] >> 16;
    rgba[(i * 4) + 1] = (out[i] >> 8) & 255;
    rgba[(i * 4) + 2] = out[i] & 255;
    rgba[(i * 4) + 3] = 255;
  }
  return { rgba, lamps };
}
