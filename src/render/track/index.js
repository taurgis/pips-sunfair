/** @file What `track` puts in the picture. A stand-in until package CR. */

/** @param {import('../../contracts.js').Painter} _painter */
export function createTrack(_painter) {
  return {
    /** @param {import('../../contracts.js').DayPlan} _plan @param {number} _t */
    put(_plan, _t) {},
    changed() {},
    dispose() {},
  };
}
