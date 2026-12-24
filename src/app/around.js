/** @file Which rides are heard where the child looks. A stand-in until package MU. */

/**
 * @param {{ audio: import('../contracts.js').Audio }} deps
 */
export function createAround({ audio }) {
  return {
    /** @param {import('../contracts.js').Camera} _camera @param {number} _t */
    update(_camera, _t) {
      audio.around([]);
    },
  };
}
