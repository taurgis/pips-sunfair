/**
 * @file Parks for measuring, built as plain days: a ladder of paths, rides above them, stalls facing them.
 * No rules of the park are asked, so that these parks stay the same while those change.
 */
import { RIDES, THINGS } from '../../src/shared/catalog/index.js';
import { N } from '../../src/shared/iso.js';
import { rnd } from '../../src/core/day/rnd.js';
import { worldOf } from '../../src/core/world/index.js';

/** Rows of paths, from the avenue up and down. */
const ROWS = [36, 29, 43, 22, 50, 15];
const LEFT = 10;
const RIGHT = 53;

/**
 * @param {object} [wanted]
 * @param {number} [wanted.rides]
 * @param {Record<string, number>} [wanted.things] how many of each kind
 * @param {number} [wanted.seed]
 * @param {boolean} [wanted.water] whether there are lakes between what stands there, and bridges over them
 * @returns {import('../../src/contracts.js').DayInput}
 */
export function makePark({ rides = 4, things = { icecream: 2 }, seed = 0, day = 8, kind = 'plain', water = false } = {}) {
  const world = worldOf('home');
  const used = new Set();
  const paths = new Set();
  const out = { rides: [], things: [] };
  let id = 1;
  const free = (x, y, w, h) => {
    for (let v = y; v < y + h; v++) {
      for (let u = x; u < x + w; u++) {
        const tile = v * N + u;
        if (!world.ground[tile] || world.road[tile] || used.has(tile) || paths.has(tile)) return false;
      }
    }
    return true;
  };
  const take = (x, y, w, h) => {
    for (let v = y; v < y + h; v++) for (let u = x; u < x + w; u++) used.add(v * N + u);
  };
  /** The ladder is laid first: every row from left to right, and a way down the middle. */
  const lay = (x, y) => {
    const tile = y * N + x;
    if (world.ground[tile] && !world.road[tile]) paths.add(tile);
  };
  for (const row of ROWS) for (let x = LEFT; x < RIGHT; x++) lay(x, row);
  for (let y = Math.min(...ROWS); y <= Math.max(...ROWS); y++) lay(32, y);
  const linked = (x, row, w) => {
    for (let u = x; u < x + w; u++) if (!paths.has(row * N + u) && !world.road[row * N + u]) return false;
    return true;
  };
  /** The free places of a given size above the rows of paths, near the gate first, in a mixed order. */
  const slot = (w, h, n) => {
    const found = [];
    for (const row of ROWS) {
      for (let x = LEFT; x + w <= RIGHT; x++) if (free(x, row - h, w, h) && linked(x, row, w)) found.push([x, row]);
      if (found.length > 3) break;
    }
    found.sort((a, b) => Math.abs(a[0] - 32) + rnd(seed, a[0], n) * 12 - Math.abs(b[0] - 32) - rnd(seed, b[0], n) * 12);
    return found[0] ?? null;
  };
  const queue = [];
  for (let i = 0; i < rides; i++) queue.push({ kind: Object.keys(RIDES)[i % Object.keys(RIDES).length], at: (i + 0.5) / rides });
  for (const [name, count] of Object.entries(things)) for (let i = 0; i < count; i++) queue.push({ kind: name, at: (i + 0.3) / count });
  queue.sort((a, b) => a.at - b.at);
  queue.forEach((wanted, n) => {
    const ride = RIDES[wanted.kind];
    const spec = ride ?? THINGS[wanted.kind];
    if (!spec) return;
    const [w, h] = ride ? [ride.w, ride.h] : [1, spec.serves ? 2 : 1];
    const at = slot(w, h, n);
    if (!at) return;
    const [x, row] = at;
    const y = row - h;
    take(x, y, w, h);
    if (ride) out.rides.push({ id: id++, kind: wanted.kind, x, y, opens: 0, gate: row * N + x + w - 1, out: row * N + x });
    else if (spec.serves) out.things.push({ id: id++, kind: wanted.kind, tile: y * N + x, front: (y + 1) * N + x, gate: row * N + x, opens: 0 });
    else out.things.push({ id: id++, kind: wanted.kind, tile: y * N + x, gate: row * N + x, opens: 0 });
  });
  return {
    island: 'home', day, kind, open: ['meadow', 'garden', 'beach', 'forest', 'rocks', 'snow'], ...out,
    paths: [...paths].sort((a, b) => a - b).map((tile) => [tile, 0, 1200]), guests: [], deeds: [],
    ...(water ? { water: lakes() } : {}),
  };
  /** Twelve lakes where nothing stands; where one meets a row of the ladder, that is a bridge. */
  function lakes() {
    const wet = new Set();
    for (let n = 0; n < 12; n++) {
      const [x, y] = [LEFT + Math.floor(rnd(seed, n, 5) * (RIGHT - LEFT - 6)), 14 + Math.floor(rnd(seed, n, 6) * 38)];
      for (let v = y; v < y + 5; v++) for (let u = x; u < x + 6; u++) if (world.ground[v * N + u] && !world.road[v * N + u]
        && !used.has(v * N + u)) wet.add(v * N + u);
    }
    return [...wet].sort((a, b) => a - b).map((tile) => [tile, 0]);
  }
}
