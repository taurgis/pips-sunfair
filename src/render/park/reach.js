/**
 * @file What a stall, a bin or a bench reaches, as colour on the paths (docs/screen.md, section 7): green with small white
 * squares where one is near enough already, yellow with ringed ones where the one in the hand would add it, and an edge round all
 * that this one reaches. It lies under everybody and the stones shine through. What is new after a change glows yellow and
 * turns green. Where somebody missed it their picture hangs, and a tick once the one in the hand reaches there.
 */
import { N, TILES } from '../../shared/iso.js';

/** Numbers for one corner of a triangle, as in gl/lines.js. */
const CORNER = 12;
/** So high above the ground, in tiles: it lies on a bridge too. */
const HIGH = 0.02;
const GREEN = [0.56, 0.93, 0.72];
const LEAF = [0.16, 0.45, 0.32];
const YELLOW = [1, 0.8, 0.24];
const INK = [0.11, 0.25, 0.29];
const CREAM = [1, 0.98, 0.92];
/** How much each layer colours the ground, from the bottom to the top. */
const LAYERS = /** @type {const} */ ({ 'veil-have': 0.66, 'veil-marks': 0.8, 'veil-fresh': 0.85, 'veil-gives': 0.55, 'veil-edge': 0.92 });
/** Seconds: to come and go, how long the new stays yellow, and how long it takes to turn green. */
const FADE = 0.18;
const STAYS = 0.5;
const TURNS = 0.9;
/** What hangs over a place where it was missed. */
const PICTURES = { hungry: 'b.hungry', thirsty: 'b.thirsty', toilet: 'b.wc', paper: 'b.litter' };
/** Before what stands there: half seen through what is in front (see crowd/index.js). */
const ABOVE = 4 | 8;

/** Flat faces on the ground, written at once: there can be hundreds, and a finger that goes on asks for them again. */
function createFlat(lift) {
  let data = new Float32Array(CORNER * 6 * 256);
  let used = 0;
  return {
    /** @param {number} x0 @param {number} y0 @param {number} x1 @param {number} y1 @param {number[]} colour */
    face(x0, y0, x1, y1, colour) {
      if (used + CORNER * 6 > data.length) {
        const more = new Float32Array(data.length * 2);
        more.set(data);
        data = more;
      }
      for (const [x, y] of [[x0, y0], [x1, y0], [x1, y1], [x0, y0], [x1, y1], [x0, y1]]) {
        data[used] = x;
        // The height just inside the face, so that the next tile does not count.
        data[used + 1] = HIGH + lift(x + (x0 + x1 - 2 * x) * 0.01, y + (y0 + y1 - 2 * y) * 0.01);
        data[used + 2] = y;
        data.set(colour, used + 6);
        data[used + 10] = 1;
        used += CORNER;
      }
    },
    data: () => data.slice(0, used),
  };
}

/**
 * @param {import('../../contracts.js').Painter} painter
 * @param {(x: number, y: number) => number} lift how high a bridge is there
 */
export function createReachView(painter, lift) {
  /** @type {import('../../contracts/picture.js').Reach|null} */
  let what = null;
  /** How far it has come up, 0 to 1, and whether it goes away. */
  let up = 0;
  let goes = false;
  /** Seconds since something new was put down. */
  let since = Infinity;
  let glows = false;
  let last = 0;

  const on = (list, x, y) => x >= 0 && y >= 0 && x < N && y < N && list[y * N + x] === 1;
  const fill = (flat, x, y, colour) => flat.face(x, y, x + 1, y + 1, colour);
  const square = (flat, x, y, half, colour) => flat.face(x + 0.5 - half, y + 0.5 - half, x + 0.5 + half, y + 0.5 + half, colour);
  /** A strip along every side of a tile where the list ends. */
  function edge(flat, list, x, y, wide, colour) {
    if (!on(list, x, y - 1)) flat.face(x, y, x + 1, y + wide, colour);
    if (!on(list, x, y + 1)) flat.face(x, y + 1 - wide, x + 1, y + 1, colour);
    if (!on(list, x - 1, y)) flat.face(x, y, x + wide, y + 1, colour);
    if (!on(list, x + 1, y)) flat.face(x + 1 - wide, y, x + 1, y + 1, colour);
  }

  /** One layer for each tile of a list. */
  function lay(name, list, draw) {
    const flat = createFlat(lift);
    if (list) for (let tile = 0; tile < TILES; tile++) if (list[tile] === 1) draw(flat, tile % N, Math.floor(tile / N), tile);
    painter.lines(name, flat.data());
  }

  /** The layers of what is there, or only those of what is in the hand. */
  function draw(all) {
    const { have, gives, fresh } = /** @type {import('../../contracts/picture.js').Reach} */ (what);
    if (all) {
      lay('veil-have', have, (flat, x, y) => fill(flat, x, y, GREEN));
      lay('veil-marks', have, (flat, x, y) => {
        square(flat, x, y, 0.12, CREAM);
        edge(flat, have, x, y, 0.06, LEAF);
      });
      lay('veil-fresh', fresh, (flat, x, y) => fill(flat, x, y, YELLOW));
    }
    lay('veil-gives', gives, (flat, x, y, tile) => have[tile] !== 1 && fill(flat, x, y, YELLOW));
    lay('veil-edge', gives, (flat, x, y, tile) => {
      if (have[tile] !== 1) {
        square(flat, x, y, 0.2, INK);
        square(flat, x, y, 0.12, CREAM);
      }
      edge(flat, gives, x, y, 0.15, INK);
      edge(flat, gives, x, y, 0.08, CREAM);
    });
  }

  const same = (a, b) => a === b || Boolean(a && b && a.every((value, i) => value === b[i]));

  return {
    /** @param {import('../../contracts/picture.js').Reach|null} next */
    show(next) {
      goes = !next;
      if (!next) return;
      const all = !what || Boolean(next.fresh) || !same(what.have, next.have);
      if (next.fresh) since = 0;
      if (all) glows = Boolean(next.fresh);
      what = next;
      draw(all);
    },
    /** On every frame. @param {number} seconds @param {boolean} calm */
    put(seconds, calm) {
      const dt = Math.min(0.1, Math.max(0, seconds - last));
      last = seconds;
      if (!what) return;
      up = Math.max(0, Math.min(1, up + (goes ? -dt : dt) / FADE));
      since += dt;
      const glow = Math.max(0, Math.min(1, 1 - (since - STAYS) / TURNS));
      if (goes && up === 0) what = null;
      if (!what) {
        for (const name of Object.keys(LAYERS)) painter.lines(name, null);
        return;
      }
      if (!glow && glows) {
        glows = false;
        painter.lines('veil-fresh', null);
      }
      for (const [name, much] of Object.entries(LAYERS)) painter.veil?.(name, much * up * (name === 'veil-fresh' ? glow : 1));
      if (goes) return;
      for (const { x, y, held } of what.spots) {
        const id = painter.id('balloons', held ? 'b.yes' : PICTURES[what.need]);
        const bob = calm ? 0 : 0.05 * Math.sin(seconds * 3 + x);
        if (id) painter.put(id, x, 0.5 + lift(x, y) + bob, y, 3, ABOVE, 0);
      }
    },
  };
}
