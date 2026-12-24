/** @file The numbers of the day. 100 ticks are an hour in the park; a body walks half a tile a tick. */

/** A day, in ticks, and the last tick for which anything is reserved: going home may take a while. */
export const T = 1200;
export const LAST = 1800;
/** Nobody comes closer than this to somebody else, in tiles. */
export const GAP = 0.34;
/** The largest step of one tick, in tiles. */
export const STEP = 0.5;

/** Who comes: so many stand at the gate before it opens, each ride brings so many, and never more than this. */
export const EARLY = 10;
export const PER_RIDE = 17;
export const MOST = 420;

/** Ticks at a stall, and on a bench. */
export const SERVE = 14;
export const SIT = 30;
/** Cells somebody walks for food, drink or a toilet. */
export const REACH = 40;
export const BENCH_REACH = 50;
/** Ticks somebody only thinks of food before it is missed when they go elsewhere, and until it is forgotten. */
export const GRACE = 40;
export const FORGET = 260;
/** A line that takes less than this is short; one that takes more is too long to join. */
export const SHORT = 65;
export const LONG = 110;
/** Steps from which somebody notices something new, and the share of those who go there at once. */
export const SIGHT = 60;
export const CURIOUS = 0.6;
/** Ticks before somebody who found nothing tries again, and between two looks of somebody who strolls. */
export const RETRY = 6;
export const STROLL = 12;
/** Two arrivals at the end of a line are at least this far apart, so that they never touch. */
export const APART = 3;
/** So much wilder than somebody likes is still fun. */
export const DARE = 0.9;
/** Rides that somebody has in mind for the day. */
export const PAGES = 5;

/** Ranks: what comes first within one tick. */
export const CHANGES = 0;
export const ROUNDS = 1;
export const FRIENDS = 2;
export const ARRIVALS = 3;
export const DECIDES = 4;
export const CHECKS = 5;
