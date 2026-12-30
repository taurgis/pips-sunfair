/**
 * @file The sorts of track (docs/water.md section 5): the line, the planner and the handles are the same for all of
 * them. A sort says how long the way under a hill after the station is, how its cars are and which pieces it takes.
 * A track without a sort in its data is a coaster, and stays the same to the byte.
 */
import { CAR_GAP, CARS, HEAD } from './rules.js';

/**
 * `ride`: the kind of ride that such a track is. `sheds`: tiles of level way after the station, under a hill, the best
 * first; 0 for none. `cars`, `gap`, `head`: how many cars, how far apart, and where the first one stands: the middle of
 * the train is the same for every sort. `ahead`: where the rows of seats are in a car, from its middle. `dark`: how fast
 * the train goes under the hill, tiles a second. `splashes`: the shapes of a splash (splash.js) that are tried, the best
 * first. `spray`: how high its water flies, of a coaster's. `not`: pieces that this sort does not take, with what a drawn
 * sign for one becomes.
 *
 * @typedef {{ name: 'coaster'|'ferry', ride: 'coaster'|'moon-ferry', sheds: readonly number[], cars: number, gap: number,
 *   head: number, axle: number, ahead: readonly number[], dark: number, splashes: readonly number[],
 *   spray: number, not: Readonly<Record<string, string>> }} Sort
 */
/** @type {Readonly<{ coaster: Readonly<Sort>, ferry: Readonly<Sort> }>} */
export const SORTS = Object.freeze({
  coaster: Object.freeze({
    name: 'coaster', ride: 'coaster', sheds: Object.freeze([0]), cars: CARS, gap: CAR_GAP, head: HEAD, axle: 0.18,
    ahead: Object.freeze([-0.03]), dark: 0, splashes: Object.freeze([1, 2]), spray: 1,
    not: Object.freeze({}),
  }),
  // Two halves of one boat with a hinge between them, two rows in each. Nothing turns over: a curl becomes a round.
  ferry: Object.freeze({
    name: 'ferry', ride: 'moon-ferry', sheds: Object.freeze([5, 3]), cars: 2, gap: 1, head: 2.525, axle: 0.3,
    ahead: Object.freeze([0.22, -0.26]), dark: 1, splashes: Object.freeze([3, 1, 2]), spray: 0.55,
    not: Object.freeze({
      loop: 'helix', lean: 'helix', serpent: 'helix', curls: 'helix', corkscrew: 'helix', roll: 'helix', overbank: 'hill',
    }),
  }),
});

/** @param {{ sort?: string }|null|undefined} data of a track, or the track itself */
export const sortOf = (data) => (data?.sort === 'ferry' ? SORTS.ferry : SORTS.coaster);

/** What tells the sort of a track in its data: nothing for a coaster. @returns {{ sort?: 'ferry', shed?: number }} */
export const keptOf = (data) => (data?.sort ? { sort: data.sort, shed: data.shed ?? 0 } : {});

/** The sort of a ride of this kind, or null for a ride without a track. */
export const sortFor = (kind) => Object.values(SORTS).find((sort) => sort.ride === kind) ?? null;
