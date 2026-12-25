/**
 * @file Types of what visitors missed, the balloon over it, and what helps against it (docs/behaviour.md section 3).
 */

/** @typedef {import('../contracts.js').Tick} Tick */
/** @typedef {import('../contracts.js').Tile} Tile */
/** @typedef {import('../contracts.js').Need} Need */

/** Somebody missed something, at this moment and place. */
/** @typedef {{ need: Need, tick: Tick, tile: Tile, visitor: number }} Trouble */
/**
 * What was put down against a balloon and helps: the `thing`, from tick `from` on, and `who` gets something there within a
 * minute, the first served first. At tick `until` the first has it, or shade, a roof or a bin has stood there a moment.
 * @typedef {{ thing: number, x: number, y: number, from: Tick, until: Tick, who: number[] }} BalloonAnswer
 */
/** Troubles close to each other, for one balloon. `lead`: where the sun goes when a finger taps it, just before the first. */
/**
 * @typedef {{
 *   need: Need, x: number, y: number, count: number, first: Tick, lead: Tick, visitors: number[], help?: BalloonAnswer,
 * }} Balloon
 */
/**
 * `balloons()` of a day gives at most so many that nothing helps, and all that were helped. `answer` of a day says what
 * helps against a balloon of another plan of the same day, put down from tick `since` on.
 * @typedef {(balloon: Balloon, since?: Tick) => BalloonAnswer|null} Answers
 */

export {};
