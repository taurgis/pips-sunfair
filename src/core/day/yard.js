/**
 * @file The ways in the yard of a ride. The ride's facts say where the places are (`line`, `door`, `exit`, in
 * tiles from the lot's corner, shared/catalog/yard.js); the ways in from the path and out to it are here.
 *
 * In: from the path tile under the right end into the free strip below the lowest row, along it, and straight
 * up to the last place. Out: from the exit straight down the free column at the left.
 */
import { EAST } from '../../shared/catalog/index.js';
import { xOf, yOf } from './cells.js';

/** The free strip is so far above the path's edge, and the quarter's middle a quarter tile below it. */
const STRIP = 0.12 + 0.25;

/**
 * @param {import('../../contracts.js').RideSpec} spec as it is when it looks south
 * @param {{ x: number, y: number, face?: number, gate: number, out: number }} ride
 */
export function yardOf(spec, ride) {
  /* What looks east is worked out as if it looked south, with x and y changed places, and then turned back. */
  const round = ride.face === EAST;
  const turned = /** @returns {[number, number]} */ ([x, y]) => (round ? [y, x] : [x, y]);
  const [x0, y0] = turned([ride.x, ride.y]);
  /** @returns {[number, number]} */
  const at = ([x, y]) => [x0 + x, y0 + y];
  const on = (cell) => turned([xOf(cell), yOf(cell)]);
  const places = spec.line.map(at);
  const door = at(spec.door);
  const exit = at(spec.exit);
  const gate = ride.gate * 4 + (round ? 0 : 2);
  const out = ride.out * 4 + 3;
  const tail = places[places.length - 1];
  const strip = on(gate)[1] - STRIP;
  return {
    places: places.map(turned), door: turned(door), gate, out,
    /** How far the strip lies below the last place. */
    lead: strip - tail[1],
    /** From the path to the last place. */
    enter: [on(gate), [on(gate)[0], strip], [tail[0], strip], tail].map(turned),
    /** From the exit back to the path. */
    leave: [exit, [exit[0], on(out)[1] - STRIP], on(out)].map(turned),
  };
}
