/** @file What `pip` puts in the picture. A stand-in until package PP. */

/** @param {import('../../contracts.js').Painter} _painter */
export function createPip(_painter) {
  return {
    /** @param {import('../../contracts.js').DayPlan} _plan @param {number} _t */
    put(_plan, _t) {},
    changed() {},
    dispose() {},
  };
}
