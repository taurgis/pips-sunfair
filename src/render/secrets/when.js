/**
 * @file When each small secret is there (docs/lasting.md section 1): from the park, the number of its day and the
 * tick alone. No chance and no calendar, so that with the sun back and forth a secret is the same each time.
 * No DOM here: `tools/secrets/` asks these for a hundred parks.
 */
import { comesOn } from '../../core/day/passers.js';
import { N } from '../../shared/iso.js';

/** From which day of the park each secret can come. Apart, so that two new ones seldom come on one day. */
export const FROM = Object.freeze({ fireflies: 3, ducklings: 4, cat: 6, owl: 8, peacock: 10, squirrel: 12 });
/** The turn of each among three days, while the park is young (core/day/passers.js). */
const TURN = { fireflies: 1, ducklings: 2, cat: 2, owl: 0, peacock: 1, squirrel: 0 };
const comes = (name, day) => day >= FROM[name] && comesOn(TURN[name], day);

/** The trees that an owl sits in, once they have stood this many days. */
const TREES = new Set(['tree', 'tree2', 'stonepine', 'willow', 'spruce']);
export const OLD = 4;

const first = (a, b) => (a.since ?? 0) - (b.since ?? 0) || a.id - b.id;

/**
 * The owl's tree and the tick at which she comes, or null. The oldest tree; she comes at dusk.
 * @param {{ things: any[] }} park @param {number} day
 */
export function owlOf(park, day) {
  if (!comes('owl', day)) return null;
  const tree = park.things.filter((thing) => TREES.has(thing.kind) && (thing.since ?? day) <= day - OLD && !(thing.until <= 1200)).sort(first)[0];
  return tree ? { tree, from: Math.max(tree.opens, 1076 + ((tree.tile % N) * 7) % 40) } : null;
}

/** What fireflies live among, and what is too bright for them: with how far off it has to stand, in tiles. */
const GREEN = new Set(['tree', 'tree2', 'stonepine', 'willow', 'spruce', 'bush', 'hedge', 'topiary', 'hydrangea', 'lavender', 'rose', 'tulip',
  'daisies', 'foxglove', 'pink', 'bunch', 'sun', 'shroom', 'pond', 'planter']);
const BRIGHT = { lamp: 4, lantern: 4, lights: 4, icecream: 2, drinks: 2, chips: 2, toilet: 2, shelter: 2 };
const TOGETHER = 3;

/** How far apart two tiles are, along the longer side. */
export const apart = (a, b) => Math.max(Math.abs((a % N) - (b % N)), Math.abs(Math.floor(a / N) - Math.floor(b / N)));

const there = (stay) => !(stay.until <= 1200);

/**
 * The green among which fireflies come, or null: three or more green things close together, where few lamps stand.
 * @param {{ things: any[] }} park @param {number} day
 * @returns {{ green: any[], from: number }|null}
 */
export function firefliesOf(park, day) {
  if (!comes('fireflies', day)) return null;
  const green = park.things.filter((thing) => GREEN.has(thing.kind) && (thing.since ?? day) < day && there(thing)).sort(first);
  const bright = park.things.filter((thing) => BRIGHT[thing.kind] && there(thing));
  for (const one of green) {
    const near = green.filter((other) => apart(other.tile, one.tile) <= 2);
    if (near.length >= TOGETHER && !bright.some((light) => apart(light.tile, one.tile) <= BRIGHT[light.kind])) return { green: near, from: 1050 };
  }
  return null;
}

/** Stalls with a roof that carries a cat: flat on top, or a gentle slope. */
const ROOFS = new Set(['toilet', 'icecream']);
export const ROOF_DAYS = 3;

/** The stall on whose roof a cat sleeps, or null: the one that has stood longest, a few days at least. */
export function catOf(park, day) {
  if (!comes('cat', day)) return null;
  return park.things.filter((thing) => ROOFS.has(thing.kind) && (thing.since ?? day) <= day - ROOF_DAYS && there(thing)).sort(first)[0] ?? null;
}

const FLOWERS = new Set(['tulip', 'daisies', 'rose', 'lavender', 'foxglove', 'hydrangea', 'pink', 'bunch', 'sun', 'planter']);
/** So many kinds of flowers together. */
const KINDS = 3;
/** The spots near a flower, a tile apart, those in front of it first: [across, down] in tiles. */
const BESIDE = [[1, 1], [0, 2], [2, 0], [1, 2], [2, 1], [2, 2], [-1, 2], [2, -1], [-2, 0], [0, -2], [-2, 2], [2, -2], [-2, -2],
  [0, 3], [3, 0], [2, 3], [3, 2], [-1, 3], [3, -1], [-3, 0], [0, -3], [3, 3], [-3, 3], [3, -3]];

/**
 * Where the peacock stands, or null: beside a bed with three kinds of flowers, on a tile of grass with nothing on it, as
 * wide as his open train, where no tree is before him if there is such a place.
 * @param {{ things: any[] }} park @param {number} day @param {(tile: number) => boolean} free grass with nothing on it
 * @param {(tile: number) => boolean} [seen]
 * @returns {number|null} the tile
 */
export function peacockOf(park, day, free, seen = () => true) {
  if (!comes('peacock', day)) return null;
  const flowers = park.things.filter((thing) => FLOWERS.has(thing.kind) && (thing.since ?? day) < day && there(thing)).sort(first);
  let hidden = null;
  for (const one of flowers) {
    const near = flowers.filter((other) => apart(other.tile, one.tile) <= 3);
    if (new Set(near.map((other) => other.kind)).size < KINDS) continue;
    for (const [u, v] of BESIDE) {
      const tile = one.tile + v * N + u;
      if (!free(tile)) continue;
      if (seen(tile)) return tile;
      hidden ??= tile;
    }
  }
  return hidden;
}

/** The squirrel rides after this tick, from a stop where the train waits this long. */
const AFTER = 300;
const WAIT = 6;
/** How far from the engine its tree may stand, in tiles. */
const REACH = 3.4;
const POSTS = new Set([...TREES, 'lamp', 'lantern', 'lights']);

/** Whether a lamp post or another tree stands where the squirrel would jump, from its tree to the engine. */
function inTheWay(park, tree, engine) {
  const from = { x: (tree.tile % N) + 0.5, y: Math.floor(tree.tile / N) + 0.5 };
  const [ax, ay] = [engine.x - from.x, engine.y - from.y];
  return park.things.some((thing) => {
    if (thing === tree || !POSTS.has(thing.kind) || thing.until <= 1200) return false;
    const [px, py] = [(thing.tile % N) + 0.5 - from.x, Math.floor(thing.tile / N) + 0.5 - from.y];
    const along = Math.max(0, Math.min(1, (px * ax + py * ay) / (ax * ax + ay * ay || 1)));
    return (px - ax * along) ** 2 + (py - ay * along) ** 2 < 0.3;
  });
}

/**
 * The squirrel's day, or null: a stop of the train with a tree close by. It jumps on
 * while the train stands there, and off when the train stands there again.
 * @param {{ things: any[] }} park @param {number} day
 * @param {{ id: number, stops: { rails: number[], platform: number[] }[] }[]} railways
 * @param {(id: number, stop: number) => { x: number, y: number }} engineAt the middle of the engine when it stands there
 * @param {(id: number) => { to: number, visits: { stop: number, from: number, to: number }[] }|null} times
 */
export function squirrelOf(park, day, railways, engineAt, times) {
  if (!comes('squirrel', day)) return null;
  const trees = park.things.filter((thing) => TREES.has(thing.kind) && (thing.since ?? day) < day && !(thing.until <= 1200)).sort(first);
  let before = null;
  for (const rails of railways) {
    const today = times(rails.id);
    if (!today) continue;
    for (let stop = 0; stop < rails.stops.length; stop++) {
      const at = today.visits.filter((visit) => visit.stop === stop && visit.from >= AFTER);
      const on = at.findIndex((visit) => visit.to - visit.from >= WAIT);
      const off = at[on + 1];
      if (on < 0 || !off || off.from + WAIT > today.to) continue;
      const engine = engineAt(rails.id, stop);
      for (const tree of trees) {
        const dx = (tree.tile % N) + 0.5 - engine.x;
        const dy = Math.floor(tree.tile / N) + 0.5 - engine.y;
        if (dx * dx + dy * dy > REACH * REACH || inTheWay(park, tree, engine)) continue;
        const found = { train: rails.id, stop, tree, on: at[on].from + 2, off: off.from + 2 };
        /* A tree behind the train, seen from the child, hides nothing of it. */
        if (dx + dy <= 0) return found;
        before ??= found;
      }
    }
  }
  return before;
}
