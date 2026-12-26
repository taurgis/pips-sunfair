/**
 * @file What each card begins with, and whether a child built on it (TP1). The parks of the beginnings are made by
 * `npm run beginnings` from tools/beginnings/; the device only reads their text. Where they are kept: app/islands.js.
 */
import { createPark, everything, newState, readPark } from '../../core/park/index.js';
import fair from './fair.js';
import west from './west.js';
import wood from './wood.js';

/**
 * The park of a beginning as its recipe made it, the hour it opens at, late enough that visitors are in, and where the
 * child looks when it opens, when that is not where every park opens: at its lake.
 */
export const START = Object.freeze({
  fair: Object.freeze({ park: fair, sun: 220 }),
  wood: Object.freeze({ park: wood, sun: 220, at: Object.freeze({ x: 36, y: 46 }) }),
  west: Object.freeze({ park: west, sun: 220, at: Object.freeze({ x: 36, y: 47 }) }),
});

/** A new park for a card; the empty island has no name. @param {import('../../contracts.js').Beginning|null} name */
export const startState = (name) => (name ? readPark(START[name].park) : newState('free'));

/** The hour a card opens at when nothing is kept of it. @param {import('../../contracts.js').Beginning|null} name */
export const startSun = (name) => (name ? START[name].sun : 0);

/** A packed park writes its fields in another order: the order says nothing. */
const sorted = (_, value) => (value && typeof value === 'object' && !Array.isArray(value)
  ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1)))
  : value);

/** What stands there, without what only tells when it was put down. */
const standing = (stays) => stays
  .filter((stay) => stay.until === undefined)
  .map(({ id: _id, since: _since, opens: _opens, ...what }) => JSON.stringify(what, sorted))
  .sort();

/** Everything a child could have changed in a park, as one text. @param {import('../../contracts.js').ParkState} state */
export function shapeOf(state) {
  const paths = [...state.paths].filter(([, stay]) => stay.until === undefined).map(([tile]) => tile).sort((a, b) => a - b);
  return JSON.stringify([
    standing(state.rides), standing(state.things), standing(state.trains ?? []), paths, state.theme ?? null, state.themes ?? null,
  ]);
}

const shapes = new Map();

/**
 * Whether nothing was built, taken away or dressed up since this card was begun.
 * @param {import('../../contracts.js').ParkState} state @param {import('../../contracts.js').Beginning|null} name
 */
export function untouched(state, name) {
  if (!shapes.has(name)) shapes.set(name, shapeOf(createPark(everything(startState(name))).state));
  return shapeOf(state) === shapes.get(name);
}
