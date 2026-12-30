/**
 * @file The numbers of how somebody chooses (docs/behaviour.md section 2), all in one place. The list of rules that
 * uses them is in choose.js. 100 ticks are an hour in the park; a body walks a quarter tile, a step, a tick.
 */

/** Rides that somebody has in mind for the day, and so much wilder than somebody likes is still fun. */
export const PAGES = 5;
export const DARE = 0.9;
/** A line that takes less than this is short; one that takes more is too long to join. */
export const SHORT = 65;
export const LONG = 110;
/** A middling line is as far as so many steps more. */
export const MIDDLING = 45;
/** Steps from which somebody notices something new, and the share of those who go there at once. */
export const SIGHT = 60;
export const CURIOUS = 0.6;
/** So much somebody has to like a ride to go on it once more while there is another one (see `liking`). */
export const AGAIN = 20;
export const AGAIN_COSTS = 25;
/** Ticks at a stall, and on a bench, and how far somebody walks to one. The first day serves slower: its story is made for it. */
export const SERVE = 6;
export const FIRST_DAY_SERVE = 10;
export const SIT = 30;
export const BENCH_REACH = 50;
/** Ticks before somebody who found nothing tries again, and between two looks of somebody who strolls. */
export const RETRY = 6;
export const STROLL = 12;
/** Somebody who strolls stands so long at the view. */
export const VIEW = 8;
/** Ticks somebody only thinks of food until it is forgotten. */
export const FORGET = 260;
/** So often somebody finds nothing at all to choose before that counts as waiting. */
export const IDLE = 2;

/**
 * How patient somebody is who wants food, a drink or a toilet. `reach`: steps they walk for it. `grace`: ticks
 * they only think of it before it is missed. `stalls`: so many of the nearest they try. `tries`: ticks they watch
 * for a free way there. The first day keeps the shorter ones, which its story is made for.
 */
export const PATIENCE = { reach: 110, grace: 130, stalls: 5, tries: 35 };
export const FIRST_DAY_PATIENCE = { reach: 40, grace: 40, stalls: 2, tries: 12 };
/** For any other way somebody watches so long before they give up. */
export const TRIES = 12;

/** A new ride: who turns round for it first looks at it for so long. */
export const FIRST_LOOK = 2;

/** From this tick on somebody would rather go on this ride than the next page of their book: it is at its best then. */
export const EVENING_RIDES = { moonflower: 1000 };
/** A ride that calls on the hour: who walks so near (tiles) stops and looks, from so many ticks before it, so long. */
export const CALLING_RIDES = { 'sun-clock': { near: 7, before: 24, ticks: 20 } };

/** A balloon counts from so many visitors; in a park of at most `small` from one. */
export const BALLOON = { least: 4, small: 40, firstDay: 3 };

/**
 * The friends on the bench who walk in the park with a broom: at most `most`, and on the free island, where there
 * is no bench, so many. `see`: tiles from which they see paper. `sweep`: ticks over one; it is gone at `touch`.
 * `look`: how long one looks at something new.
 */
export const BROOM = { most: 3, free: 2, see: 20, sweep: 10, touch: 4, look: 10 };
