/**
 * @file Heavy work that is done behind the start screen, so that the first park does not stutter: the painter makes its
 * shader programs before the first set, and the sets that every park of the first day shows come in one after the other,
 * a few pieces a frame.
 */
import { guard, waited } from './guard.js';

/** The land first: it is the largest part of the first picture. */
const SETS = ['common', 'land', 'visitors', 'meadow', 'pip', 'elephant-asleep'];

/** @param {{ painter: import('../contracts.js').Painter }} parts */
export function warmUp({ painter }) {
  guard(() => {
    waited(async () => {
      for (const set of SETS) await painter.load(set);
    });
  });
}
