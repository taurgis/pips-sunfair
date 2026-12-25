/**
 * @file Bridges on the screen (docs/water.md section 3). A path over water is a flat deck of planks on posts; over the way
 * of the boats it climbs, a ramp, an arch of one to three tiles with a railing and a ramp down. Which tile is which comes
 * from the rules (core/park/bridges.js). `lift` says how high somebody stands on one, on the same straight pieces that are
 * drawn, so that no foot is in a deck or above it.
 */
import { bridgesOf } from '../../core/park/bridges.js';
import { N, TILES } from '../../shared/iso.js';
import { ARCH, DECK, SURFACE } from '../../shared/water.js';
import { createTris } from '../gl/tris.js';

const FLAT = 1;
const OVER = 2;
const RAMP = 3;
/** The straight pieces of a ramp or an arch along its tile, and the planks of a flat deck. */
const PIECES = 5;
const PLANKS = 4;
/** How much higher an arch is in its middle than at its ends. */
const CROWN = 0.08;
const RAIL = 0.24;
const THICK = 0.09;
const COLOURS = { plank: ['#e3b688', '#d9a373'], side: '#9a6238', post: '#8a5a34', rail: '#c9774e', top: '#e88a5e' };
const smooth = (s) => s * s * (3 - 2 * s);

/** @param {import('../../contracts.js').Painter} painter */
export function createBridges(painter) {
  const kind = new Uint8Array(TILES);
  /** 1: the bridge runs along x here, 2: along y. */
  const axis = new Uint8Array(TILES);
  /** For each side without a deck or a path beside it: 1 at -x, 2 at +x, 4 at -y, 8 at +y. */
  const open = new Uint8Array(TILES);
  const heights = new Float32Array(TILES * (PIECES + 1));
  /** 1 where a ramp stands: no path stones lie under it. */
  const ramps = new Uint8Array(TILES);
  let count = 0;
  let shown = '';

  function rise(paths, water, sailed) {
    const { arch, ramp } = bridgesOf({ path: paths, sailed, held: new Uint8Array(TILES) });
    for (let tile = 0; tile < TILES; tile++) {
      const at = tile * (PIECES + 1);
      if (arch[tile]) {
        const step = arch[tile] === 1 ? 1 : N;
        let [before, after] = [0, 0];
        while (arch[tile - (before + 1) * step] === arch[tile]) before++;
        while (arch[tile + (after + 1) * step] === arch[tile]) after++;
        kind[tile] = OVER;
        axis[tile] = arch[tile];
        for (let i = 0; i <= PIECES; i++) {
          const u = (2 * (before + i / PIECES)) / (before + after + 1) - 1;
          heights[at + i] = ARCH + CROWN * (1 - u * u);
        }
      } else if (ramp[tile]) {
        const low = water[tile] ? DECK : 0;
        kind[tile] = RAMP;
        ramps[tile] = 1;
        axis[tile] = Math.abs(ramp[tile]) === 1 ? 1 : 2;
        for (let i = 0; i <= PIECES; i++) heights[at + i] = low + (ARCH - low) * smooth(ramp[tile] > 0 ? i / PIECES : 1 - i / PIECES);
      }
    }
  }

  /**
   * The bridges as they are now.
   * @param {Uint8Array} paths from `pathsAt` @param {Uint8Array} water from `waterAt` @param {Uint8Array} sailed the tiles
   *   that boats sail on
   */
  function lay(paths, water, sailed) {
    kind.fill(0);
    axis.fill(0);
    ramps.fill(0);
    if (sailed.includes(1)) rise(paths, water, sailed);
    const walks = (tile) => paths[tile] === 1 || kind[tile] !== 0;
    count = 0;
    let key = '';
    for (let tile = 0; tile < TILES; tile++) {
      if (!kind[tile]) {
        if (!paths[tile] || !water[tile]) continue;
        kind[tile] = FLAT;
        const across = (walks(tile - 1) ? 1 : 0) + (walks(tile + 1) ? 1 : 0);
        axis[tile] = across > (walks(tile - N) ? 1 : 0) + (walks(tile + N) ? 1 : 0) ? 1 : 2;
        heights.fill(DECK, tile * (PIECES + 1), (tile + 1) * (PIECES + 1));
      }
      count++;
      open[tile] = (walks(tile - 1) ? 0 : 1) | (walks(tile + 1) ? 0 : 2) | (walks(tile - N) ? 0 : 4) | (walks(tile + N) ? 0 : 8);
      key += `${tile},${kind[tile]},${axis[tile]},${open[tile]},${water[tile]},${heights[tile * (PIECES + 1)].toFixed(2)};`;
    }
    if (key === shown) return;
    shown = key;
    painter.lines('bridges', key ? draw(water) : null);
  }

  /** A flat deck of any shape: planks across the way, an edge where nothing joins, and a post into the water under it. */
  function deck(tris, tile) {
    const [x, y] = [tile % N, Math.floor(tile / N)];
    const along = axis[tile] === 1;
    const sides = open[tile];
    const at = (u, v, h) => [x + u, h, y + v];
    const [left, right, top, bottom] = [sides & 1 ? 0.06 : 0, sides & 2 ? 0.94 : 1, sides & 4 ? 0.06 : 0, sides & 8 ? 0.94 : 1];
    for (let i = 0; i < PLANKS; i++) {
      const [a, b] = [i / PLANKS, (i + 1) / PLANKS - 0.02];
      const [u0, u1] = along ? [Math.max(a, left), Math.min(b, right)] : [left, right];
      const [v0, v1] = along ? [top, bottom] : [Math.max(a, top), Math.min(b, bottom)];
      tris.quad(at(u0, v0, DECK), at(u1, v0, DECK), at(u1, v1, DECK), at(u0, v1, DECK), COLOURS.plank[i % 2]);
    }
    const edges = [[left, top, left, bottom, -1, 0], [right, top, right, bottom, 1, 0], [left, top, right, top, 0, -1], [left, bottom, right, bottom, 0, 1]];
    edges.forEach(([u0, v0, u1, v1, nx, ny], i) => {
      if (!(sides & (1 << i))) return;
      tris.quad(at(u0, v0, DECK), at(u1, v1, DECK), at(u1, v1, DECK - THICK), at(u0, v0, DECK - THICK), COLOURS.side, [nx, 0, ny]);
      tris.quad(at(u0, v0, DECK + 0.008), at(u1, v1, DECK + 0.008), at(u1 - nx * 0.07, v1 - ny * 0.07, DECK + 0.008),
        at(u0 - nx * 0.07, v0 - ny * 0.07, DECK + 0.008), COLOURS.rail);
      post(tris, x + u0 + (u1 - u0) * 0.22, y + v0 + (v1 - v0) * 0.22, 0.07, SURFACE, DECK, COLOURS.post);
    });
  }

  /** A ramp or an arch: planks up and over, a railing at both sides and, over water, posts. */
  function climb(tris, tile, wet) {
    const [x, y] = [tile % N, Math.floor(tile / N)];
    const along = axis[tile] === 1;
    const at = (s, a, h) => (along ? [x + s, h, y + a] : [x + a, h, y + s]);
    const h = (i) => heights[tile * (PIECES + 1) + i];
    for (let i = 0; i < PIECES; i++) {
      const [s0, s1] = [i / PIECES, (i + 1) / PIECES];
      tris.quad(at(s0, 0.06, h(i)), at(s1 - 0.012, 0.06, h(i + 1)), at(s1 - 0.012, 0.94, h(i + 1)), at(s0, 0.94, h(i)), COLOURS.plank[i % 2]);
      for (const [a, n] of [[0.06, -1], [0.94, 1]]) {
        const normal = along ? [0, 0, n] : [n, 0, 0];
        tris.quad(at(s0, a, h(i)), at(s1, a, h(i + 1)), at(s1, a, h(i + 1) - THICK), at(s0, a, h(i) - THICK), COLOURS.side, normal);
        const [r0, r1] = [h(i) + RAIL, h(i + 1) + RAIL];
        tris.quad(at(s0, a, r0), at(s1, a, r1), at(s1, a, r1 - 0.045), at(s0, a, r0 - 0.045), COLOURS.rail, normal);
        tris.quad(at(s0, a - 0.025, r0), at(s1, a - 0.025, r1), at(s1, a + 0.025, r1), at(s0, a + 0.025, r0), COLOURS.top);
      }
    }
    for (const a of [0.06, 0.94]) {
      for (const i of [1, 3, 5]) {
        const [px, , py] = at(i / PIECES - 0.02, a, 0);
        post(tris, px, py, 0.035, h(i), h(i) + RAIL - 0.02, COLOURS.rail);
      }
      if (!wet) continue;
      for (const [s, i] of [[0.06, 0], [0.94, PIECES]]) {
        const [px, , py] = at(s, a, 0);
        post(tris, px, py, 0.08, SURFACE, h(i) - 0.02, COLOURS.post);
      }
    }
  }

  function draw(water) {
    const tris = createTris();
    for (let tile = 0; tile < TILES; tile++) {
      if (kind[tile] === FLAT) deck(tris, tile);
      else if (kind[tile]) climb(tris, tile, water[tile] === 1);
    }
    return tris.data();
  }

  return {
    lay,
    /** 1 where a ramp stands at the last `lay`: the land shows no path there. */
    ramps,
    /** The next `lay` draws again, whatever it was before. */
    forget() {
      shown = '';
      kind.fill(0);
      count = 0;
    },
    /** How high somebody at (x, y), in tiles, stands above the ground. */
    lift(x, y) {
      if (!count) return 0;
      const tile = Math.floor(y) * N + Math.floor(x);
      if (!kind[tile]) return 0;
      const s = (axis[tile] === 1 ? x - Math.floor(x) : y - Math.floor(y)) * PIECES;
      const i = Math.min(PIECES - 1, Math.floor(s));
      const at = tile * (PIECES + 1) + i;
      return heights[at] + (heights[at + 1] - heights[at]) * (s - i);
    },
  };
}

/** A post: four sides, no top and no underside. */
function post(tris, x, y, wide, low, high, hex) {
  const w = wide / 2;
  const at = (a, b, h) => [x + a * w, h, y + b * w];
  for (const [a0, b0, a1, b1] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) {
    tris.quad(at(a0, b0, low), at(a1, b1, low), at(a1, b1, high), at(a0, b0, high), hex, [(a0 + a1) / 2, 0, (b0 + b1) / 2]);
  }
}
