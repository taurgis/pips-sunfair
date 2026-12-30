/** @file The numbers that hold the day together. Those of how somebody chooses are in rules.js. */

/** A day, in ticks, and the last tick for which anything is reserved: going home may take a while. */
export const T = 1200;
export const LAST = 1800;
/** Nobody comes closer than this to somebody else, in tiles. */
export const GAP = 0.34;
/** The largest step of one tick, in tiles. */
export const STEP = 0.5;

/**
 * Who comes: so many stand at the gate before it opens, each ride brings so many, and never more than this.
 * A large park grows more slowly, ride for ride, so that what is put down keeps up with who comes.
 */
export const EARLY = 10;
export const PER_RIDE = 17;
export const FIRST_RIDES = 12;
export const PER_LATER_RIDE = 9;
export const MOST = 420;

/** The walking numbers of friends start here: after every visitor, and the same however many visitors there are. */
export const FRIEND = 1000;

/** Two arrivals at the end of a line are at least this far apart, so that they never touch. */
export const APART = 3;

export { LONG, SIGHT } from './rules.js';

/** Ranks: what comes first within one tick. */
export const CHANGES = 0;
export const ROUNDS = 1;
export const FRIENDS = 2;
export const ARRIVALS = 3;
export const DECIDES = 4;
export const CHECKS = 5;
