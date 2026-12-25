/**
 * @file The weather, the shade and what a giant does: what there is at a place at a tick. The shadows fall
 * as the painter draws them: in the morning towards (-1, +1), in the evening towards (+1, -1).
 */
import { RIDES, THINGS, WILD } from '../../shared/catalog/index.js';
import { rideTiles, thingTiles } from '../park/stays.js';
import { N } from '../../shared/iso.js';
import { tilesOf } from '../train/way.js';
import { T } from './constants.js';
import { rnd } from './rnd.js';

/** It is hot on a warm day from noon to the middle of the afternoon. */
export const HOT = [450, 800];
const DEED = 60;
const DEED_REACH = 5;

/** The shower of a rainy day, or null. */
export function rainOf(input) {
  if (input.kind !== 'rain') return null;
  const from = 400 + Math.floor(rnd(input.day, 41) * 200);
  return [from, from + 150 + Math.floor(rnd(input.day, 42) * 50)];
}

const lean = (t) => (t < 400 ? [-1, 1] : t > 800 ? [1, -1] : [-0.5, -0.5]);

/**
 * The wild trees, each with the tick at which something is put where it stands. They are taken where they grow:
 * the picture moves some aside for what is beside them, also for what is only put down later in the day.
 */
export function treesOf(input, world) {
  const covered = new Map();
  const cover = (tile, at) => covered.set(tile, Math.min(at, covered.get(tile) ?? Infinity));
  for (const ride of input.rides) {
    if (!RIDES[ride.kind]) continue;
    for (const tile of [...rideTiles(ride).lot, ...(ride.track?.low ?? [])]) cover(tile, ride.opens);
  }
  for (const thing of input.things) if (THINGS[thing.kind]) for (const tile of thingTiles(thing)) cover(tile, thing.opens);
  for (const train of input.trains ?? []) for (const tile of Object.values(tilesOf(train)).flat()) cover(tile, train.opens);
  for (const [tile, opens] of input.paths) cover(tile, opens);
  for (const [tile, from] of input.water ?? []) cover(tile, from);
  return [...world.wild].map(([tile, { kind, x, y }]) => ({ kind, x, y, tile, until: covered.get(tile) ?? Infinity })).filter((tree) => tree.until > 0);
}

export function createAround(input, world) {
  const there = (stay, t) => t >= stay.opens && t < (stay.until ?? T);
  const helpers = (need) => input.things.filter((thing) => THINGS[thing.kind]?.helps?.includes(need)).map((thing) => ({
    thing, x: (thing.tile % N) + 0.5, y: Math.floor(thing.tile / N) + 0.5, reach: THINGS[thing.kind].reach ?? 2,
  }));
  const shades = helpers('hot');
  const roofs = helpers('wet');
  const bins = helpers('paper');

  const growing = treesOf(input, world);
  const wild = growing.filter((tree) => WILD[tree.kind].shade);

  const within = (list, x, y, t, dx = 0, dy = 0) => list.some((s) => there(s.thing, t)
    && (s.x + dx - x) * (s.x + dx - x) + (s.y + dy - y) * (s.y + dy - y) <= s.reach * s.reach);
  const deed = (roof, x, y, from, to) => input.deeds.some((d) => (d.kind === 'octopus') === roof && d.at < to && d.at + DEED > from
    && (d.x - x) * (d.x - x) + (d.y - y) * (d.y - y) <= DEED_REACH * DEED_REACH);

  return {
    /** Is nothing growing where somebody would stand, at the start of the day? */
    clear: (x, y) => growing.every((tree) => {
      const room = WILD[tree.kind].wide + 0.15;
      return tree.tile !== Math.floor(y) * N + Math.floor(x) && (tree.x - x) * (tree.x - x) + (tree.y - y) * (tree.y - y) >= room * room;
    }),
    shaded(x, y, t) {
      const [dx, dy] = lean(t);
      return within(shades, x, y, t, dx, dy) || deed(false, x, y, t, t + 1)
        || wild.some((tree) => t < tree.until
          && (tree.x + dx - x) * (tree.x + dx - x) + (tree.y + dy - y) * (tree.y + dy - y) <= WILD[tree.kind].shade * WILD[tree.kind].shade);
    },
    roofed: (x, y, t) => within(roofs, x, y, t) || deed(true, x, y, t, t + 1),
    binned: (x, y, t) => within(bins, x, y, t),
  };
}
