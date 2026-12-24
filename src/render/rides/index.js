/** @file One `RideShow` for each kind of ride: add your own line, in the order of the alphabet. A stand-in until R1 and PK. */

/** @type {Readonly<Record<string, import('../../contracts.js').RideShow>>} */
export const SHOWS = Object.freeze({
  carousel: { kind: 'carousel', still: 'still', frame: (k) => (k < 0 ? 'still' : `turn${Math.floor(k * 8) % 8}`) },
});
