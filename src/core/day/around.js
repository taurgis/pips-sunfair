/**
 * @file The weather, the shade and what a giant does: what there is at a place at a tick. The shadows fall
 * as the painter draws them: in the morning towards (-1, +1), in the evening towards (+1, -1).
 */
import { RIDES, THINGS } from '../../shared/catalog/index.js';
import { N } from '../../shared/iso.js';
import { T } from './constants.js';
import { rnd } from './rnd.js';

/** It is hot on a warm day from noon to the middle of the afternoon. */
export const HOT = [450, 800];
/** A wild tree gives so much shade. */
const WILD_REACH = 2;
const DEED = 60;
const DEED_REACH = 5;

/** The shower of a rainy day, or null. */
export function rainOf(input) {
  if (input.kind !== 'rain') return null;
  const from = 400 + Math.floor(rnd(input.day, 41) * 200);
  return [from, from + 150 + Math.floor(rnd(input.day, 42) * 50)];
}

const lean = (t) => (t < 400 ? [-1, 1] : t > 800 ? [1, -1] : [-0.5, -0.5]);

export function createAround(input, world) {
  const there = (stay, t) => t >= stay.opens && t < (stay.until ?? T);
  const helpers = (need) => input.things.filter((thing) => THINGS[thing.kind]?.helps?.includes(need)).map((thing) => ({
    thing, x: (thing.tile % N) + 0.5, y: Math.floor(thing.tile / N) + 0.5, reach: THINGS[thing.kind].reach ?? 2,
  }));
  const shades = helpers('hot');
  const roofs = helpers('wet');
  const bins = helpers('paper');

  /** Wild trees stay unless something has been put where they stand. */
  const open = new Set(input.open);
  const cleared = new Set(input.paths.map(([tile]) => tile));
  for (const thing of input.things) cleared.add(thing.tile);
  for (const ride of input.rides) {
    const spec = RIDES[ride.kind];
    for (let v = 0; v < (spec?.h ?? 0); v++) for (let u = 0; u < spec.w; u++) cleared.add((ride.y + v) * N + ride.x + u);
  }
  const wild = [];
  for (const [tile, tree] of world.wild) {
    if (!cleared.has(tile) && (!world.area || open.has(world.areas[world.area[tile]]?.name))) wild.push(tree);
  }

  const within = (list, x, y, t, dx = 0, dy = 0) => list.some((s) => there(s.thing, t)
    && (s.x + dx - x) * (s.x + dx - x) + (s.y + dy - y) * (s.y + dy - y) <= s.reach * s.reach);
  const deed = (roof, x, y, from, to) => input.deeds.some((d) => (d.kind === 'octopus') === roof && d.at < to && d.at + DEED > from
    && (d.x - x) * (d.x - x) + (d.y - y) * (d.y - y) <= DEED_REACH * DEED_REACH);

  return {
    shaded(x, y, t) {
      const [dx, dy] = lean(t);
      return within(shades, x, y, t, dx, dy) || deed(false, x, y, t, t + 1)
        || wild.some((tree) => (tree.x + dx - x) * (tree.x + dx - x) + (tree.y + dy - y) * (tree.y + dy - y) <= WILD_REACH * WILD_REACH);
    },
    roofed: (x, y, t) => within(roofs, x, y, t) || deed(true, x, y, t, t + 1),
    binned: (x, y, t) => within(bins, x, y, t),
  };
}
