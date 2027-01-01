/**
 * @file The rings of a tap on water (docs/water.md section 2): on the sea round the island and on water that a child drew.
 * Here: whether there is water under the finger, and where the rings are and how old. The land's program draws them
 * (render/gl/ripple-shader.js), on pixels of water only.
 */
import { N, TILES, inIsland, tileOf } from '../../shared/iso.js';
import { LIFE, LATER, RING, TAPS } from '../../shared/ripples.js';

/** Water this near, in tiles, is water under the finger: a finger never has to aim. */
const NEAR = 0.3;
/** In calm motion the rings are seen as they are at this age, and stay so while they fade. */
const STILL = LATER * 2 + RING * 0.25;
const ROUND = [[0, 0], [NEAR, 0], [-NEAR, 0], [0, NEAR], [0, -NEAR]];

/**
 * @param {Uint8Array} ground the kinds of the island (`world.ground`), 0 for sea
 * @param {Uint8Array} water 1 where drawn water lies at the tick that is shown
 * @param {Uint8Array} paths 1 where a path lies: over water it is a bridge
 * @param {number} x in tiles @param {number} y
 */
export function waterUnder(ground, water, paths, x, y) {
  const tileAt = (px, py) => (inIsland(px, py) ? tileOf(Math.floor(px), Math.floor(py)) : TILES);
  const here = tileAt(x, y);
  // A finger on a bridge means the bridge, not the water beside it.
  if (here < TILES && water[here] && paths[here]) return false;
  return ROUND.some(([dx, dy]) => {
    const tile = tileAt(x + dx, y + dy);
    // Beyond the map lies the sea.
    return tile === TILES ? Math.max(Math.abs(x - N / 2), Math.abs(y - N / 2)) < N : ground[tile] === 0 || (water[tile] === 1 && !paths[tile]);
  });
}

export function createRipples() {
  /** @type {{ x: number, y: number, from: number }[]} */
  const list = [];
  const out = new Float32Array(TAPS * 4);
  return {
    /** @param {number} x in tiles @param {number} y @param {number} now the clock of the screen, in seconds */
    add(x, y, now) {
      list.push({ x, y, from: now });
      if (list.length > TAPS) list.shift();
    },
    clear() {
      list.length = 0;
    },
    /** For each tap: x, y, its age in seconds and how strong it is; zeroes after the last. @param {number} now @param {boolean} calm */
    at(now, calm) {
      while (list.length && now - list[0].from >= LIFE) list.shift();
      out.fill(0);
      list.forEach(({ x, y, from }, i) => {
        const age = now - from;
        out.set([x, y, calm ? STILL : age, calm ? 1 - age / LIFE : 1], i * 4);
      });
      return out;
    },
  };
}
