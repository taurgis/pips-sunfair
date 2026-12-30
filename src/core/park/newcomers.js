/**
 * @file The rides that came later (docs/plan.md, "New rides"). They belong to the garden, but on the home island they
 * do not come with it: one at a time, each on the first morning that the hearts are enough. On the free island they
 * are there from the start, as every ride is.
 */
import { RIDES } from '../../shared/catalog/index.js';

/** In the order in which they come, with the hearts that they wait for. Who comes later adds a line. */
export const NEWCOMERS = Object.freeze([
  { kind: 'swing-boat', hearts: 350 },
  { kind: 'chair-swing', hearts: 500 },
  { kind: 'story-corner', hearts: 650 },
  { kind: 'moon-ferry', hearts: 800 },
]);

/** @param {string} kind */
export const isNewcomer = (kind) => NEWCOMERS.some((one) => one.kind === kind);

/**
 * The newcomer of this morning, if one is due. No morning brings two new things, so the caller says whether
 * something else came.
 * @param {import('../../contracts.js').ParkState} state
 * @param {boolean} busy something else is new this morning
 * @param {(kind: string) => boolean} [there] whether this version has that ride
 */
export function giveNewcomer(state, busy, there = (kind) => RIDES[kind] !== undefined) {
  if (busy || !state.open.includes('garden')) return;
  const due = NEWCOMERS.find((one) => there(one.kind) && !state.known.includes(one.kind));
  if (due && state.hearts >= due.hearts) state.known.push(due.kind);
}

/** The newcomers that a park with so many hearts will have soon. */
export const nearly = (hearts) => NEWCOMERS.filter((one) => hearts >= one.hearts - 150).map((one) => one.kind);
