/** @file What `land` puts in the picture. A stand-in until package LA. */

/** @param {import('../../contracts.js').Painter} _painter */
export function createLand(_painter) {
  return {
    /** @param {import('../../contracts.js').DayPlan} _plan @param {number} _t */
    put(_plan, _t) {},
    changed() {},
    dispose() {},
  };
}
