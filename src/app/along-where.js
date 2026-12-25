/**
 * @file What there is to ride along in, and which of it the button means: the nearest to the middle of the screen. A
 * coaster, the Moonflower or the Sun Clock while somebody has a round in it, and the little train.
 */
import { haltOf } from '../core/train/way.js';
import { specOf } from '../shared/catalog/index.js';
import { N } from '../shared/iso.js';
import { LATER_RIDE_SETS } from '../shared/later-sets.js';

/** The rides with seats that one can sit in. */
const SEATED = new Set(['chair-swing', 'lily-boats', 'moonflower', 'sun-clock', 'swing-boat']);

/**
 * @typedef {{ kind: 'coaster'|'seat'|'train', id: number, x: number, y: number }} Aboard `x`, `y`: where it stands, or
 * for the train the platform of one of its stops, in tiles
 */

/** Who sits down in which ride, looked up once for a day: the button asks on every frame. @type {WeakMap<object, Map<number, boolean>>} */
const sat = new WeakMap();

function anybody(plan, ride) {
  const day = sat.get(plan) ?? new Map();
  sat.set(plan, day);
  if (!day.has(ride)) day.set(ride, plan.rounds(ride).some((round) => Array.from(round.seats).some((who) => who >= 0)));
  return day.get(ride);
}

/** @param {import('./game.js').Desk} desk @returns {Aboard[]} */
export function aboard({ park, plan, painter, t }) {
  if (!park || !plan) return [];
  const list = /** @type {Aboard[]} */ ([]);
  for (const ride of park.state.rides) {
    // A ride whose pictures have not come yet is not there to sit in.
    if (ride.opens > t || (LATER_RIDE_SETS.includes(ride.kind) && !painter?.id(ride.kind, 'e'))) continue;
    if (ride.track) list.push({ kind: 'coaster', id: ride.id, x: ride.x + 2, y: ride.y + 1.5 });
    else if (SEATED.has(ride.kind) && anybody(plan, ride.id)) {
      const spec = specOf(ride);
      list.push({ kind: 'seat', id: ride.id, x: ride.x + spec.cx, y: ride.y + spec.cy });
    }
  }
  for (const train of park.state.trains ?? []) {
    if (!plan.train?.(train.id)) continue;
    for (const stop of train.stops) {
      const { platform } = haltOf(train, stop);
      const mean = (part) => platform.reduce((sum, tile) => sum + part(tile), 0) / platform.length + 0.5;
      list.push({ kind: 'train', id: train.id, x: mean((tile) => tile % N), y: mean((tile) => Math.floor(tile / N)) });
    }
  }
  return list;
}

/** @param {Aboard[]} list @param {{ x: number, y: number }} at the middle of the screen */
export function nearest(list, at) {
  let best = /** @type {Aboard|null} */ (null);
  for (const one of list) if (!best || Math.hypot(one.x - at.x, one.y - at.y) < Math.hypot(best.x - at.x, best.y - at.y)) best = one;
  return best;
}
