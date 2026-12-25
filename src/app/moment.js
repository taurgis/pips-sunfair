/**
 * @file The moment of a photo: what is kept of it, and how to tell later whether it still comes out the same
 * (docs/design.md section 8). A day follows from its park, so the park, the tick and the view are enough.
 */
import { createPark, packPark, readPark } from '../core/park/index.js';
import { clampTick } from '../shared/clock.js';

/** @typedef {import('../contracts.js').DayPlan} DayPlan */
/** @typedef {import('../contracts.js').Snapshot} Snapshot */

/** A step of a sixteenth tile: finer than a child sees. */
const FINE = 16;

/**
 * Where everybody is at `t`, folded into a few letters. Two days that give the same letters look the same.
 * @param {DayPlan} plan @param {number} t
 */
export function markOf(plan, t) {
  const at = /** @type {import('../contracts.js').Whereabouts} */ ({});
  let hash = 0x811c9dc5;
  const add = (n) => {
    hash = Math.imul(hash ^ (n | 0), 0x01000193) >>> 0;
  };
  const body = (found) => {
    if (!found) {
      add(-1);
      return;
    }
    add(Math.round(found.x * FINE));
    add(Math.round(found.y * FINE));
    add(found.doing.length * 256 + found.doing.charCodeAt(0));
  };
  add(plan.count);
  for (let n = 0; n < plan.count; n++) body(plan.where(n, t, at));
  for (let n = 0; n < plan.friends.length; n++) body(plan.friendAt(n, t, at));
  return hash.toString(36);
}

/**
 * Whether this plan is the day of that park: not one of before the last thing was put down.
 * @param {DayPlan|null} plan @param {import('../contracts.js').DayInput} input
 */
const fits = (plan, input) => plan !== null && JSON.stringify(plan.input) === JSON.stringify(input);

/**
 * What a photo keeps. `desk.t` is left as it is: the whole tick goes in `t`, the rest in `part`.
 * @param {{ park: import('../contracts.js').Park, plan: DayPlan|null, t: number, camera: import('../contracts.js').Camera,
 *   guests: string[], visitor: number|null, side?: number }} seen `side`: how far the view is turned @param {string} id
 * @returns {Snapshot}
 */
export function snapshotOf({ park, plan, t, camera, guests, visitor, side = 0 }, id) {
  const now = clampTick(t);
  const tick = Math.floor(now);
  const snapshot = /** @type {Snapshot} */ ({
    id, day: park.state.day, t: tick, camera: { ...camera }, park: packPark(park.state),
  });
  if (now > tick) snapshot.part = Math.round((now - tick) * 1000) / 1000;
  if (guests.length) snapshot.guests = [...guests];
  if (visitor !== null) snapshot.visitor = visitor;
  if (side) snapshot.side = side;
  if (fits(plan, { ...park.dayInput(), guests })) snapshot.mark = markOf(/** @type {DayPlan} */ (plan), tickOfPhoto(snapshot));
  return snapshot;
}

/** The exact tick of a photo. @param {Pick<Snapshot, 't'|'part'>} photo */
export const tickOfPhoto = ({ t, part }) => clampTick(t + (Number.isFinite(part) ? /** @type {number} */ (part) : 0));

/**
 * The park of a photo, and what its day is worked out from. Nothing of it is ever saved.
 * @param {Snapshot} photo
 * @returns {{ park: import('../contracts.js').Park, input: import('../contracts.js').DayInput, t: number }|null}
 *   null: a park that this version cannot read, so the photo only keeps its picture
 */
export function momentOf(photo) {
  const state = readPark(photo.park);
  if (!state) return null;
  const park = createPark(state);
  return { park, input: { ...park.dayInput(), guests: photo.guests ?? [] }, t: tickOfPhoto(photo) };
}
