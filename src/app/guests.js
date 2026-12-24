/** @file The regular guests: who comes today, and whose wish came true. A stand-in until package GU: nobody yet. */

/** @typedef {import('./game.js').Desk} Desk */

/** @param {Desk} _desk */
export function createGuests(_desk) {
  return {
    /** @returns {string[]} the names of the guests who come today */
    today: () => [],
  };
}
