/**
 * @file How high what stands in the park is, in tiles: every model full grown, rounded up, so that a track keeps clear
 * of it and nothing is put down into a track. `tests/core/park/room.test.js` holds these against the baked models.
 * The rides say it themselves (`tall`).
 */
import { RIDES, THINGS } from '../../shared/catalog/index.js';

const THING_HIGH = {
  bandstand: 1.9, bench: 0.3, bin: 0.65, birdhouse: 1.4, bunch: 1.7, bush: 0.6, cactus: 1.4, chips: 2.35, daisies: 0.3, drinks: 2.25,
  fence: 0.55, flag: 2, foxglove: 1.15, hedge: 0.6, hydrangea: 0.7, icecream: 1.55, lamp: 1.3, lantern: 1.1, lavender: 0.7,
  lights: 1.4, palm: 2.05, parasol: 1.4, pennants: 1.2, pine: 2.15, pink: 1.95, pinwheel: 1.15, planter: 0.55, pond: 0.65, redrock: 0.55,
  rock: 0.55, rose: 0.65,
  shelter: 1.55, shroom: 0.65, signpost: 1.2, spout: 1, spruce: 2.2, stonepine: 2.6, sun: 1.55, toilet: 1.85,
  topiary: 1.5, tree: 2.15, tree2: 2.65, tulip: 0.5, willow: 2.35,
};
/** What grows by itself and is no thing to put down, or the same tree as in the park. */
const WILD_HIGH = { snowpine: 2.15, snowman: 0.95, castle: 0.8, snowrock: 0.55 };
const LOW_THING = 0.65;
const RIDE_HIGH = 2.5;
const GIANT_HIGH = 5;

/** @param {string} kind of a ride, a thing or something wild */
export function tallOf(kind) {
  const spec = RIDES[kind];
  if (spec) return spec.tall ?? (spec.giant ? GIANT_HIGH : RIDE_HIGH);
  return (THINGS[kind] ? THING_HIGH[kind] : WILD_HIGH[kind] ?? THING_HIGH[kind]) ?? LOW_THING;
}

/** How many rows of a ride's lot are built on: the rows in front are its yard. */
export const deepOf = (kind) => {
  const spec = RIDES[kind];
  return Math.min(spec.h, Math.floor(spec.front + 0.1) + (kind === 'coaster' ? 1 : 0));
};
