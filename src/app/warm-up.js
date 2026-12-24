/**
 * @file Heavy work that is done behind the start screen, so that the first park does not stutter.
 * Package GL makes the shader programs here through the painter.
 */
import { guard, waited } from './guard.js';

/** @param {{ painter: import('../contracts.js').Painter }} parts */
export function warmUp({ painter }) {
  guard(() => {
    waited(() => painter.load('common'));
  });
}
