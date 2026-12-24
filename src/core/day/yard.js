/**
 * @file The ways in the yard of a ride. The ride's facts say where the places are (`line`, `door`, `exit`, in
 * tiles from the lot's corner, shared/catalog/yard.js); the ways in from the path and out to it are here.
 *
 * In: from the path tile under the right end into the free strip below the lowest row, along it, and straight
 * up to the last place. Out: from the exit straight down the free column at the left.
 */
import { xOf, yOf } from './cells.js';

/** The free strip is so far above the path's edge, and the quarter's middle a quarter tile below it. */
const STRIP = 0.12 + 0.25;

/**
 * @param {import('../../contracts.js').RideSpec} spec
 * @param {{ x: number, y: number, gate: number, out: number }} ride
 */
export function yardOf(spec, ride) {
  /** @returns {[number, number]} */
  const at = ([x, y]) => [ride.x + x, ride.y + y];
  const places = spec.line.map(at);
  const door = at(spec.door);
  const exit = at(spec.exit);
  const gate = ride.gate * 4 + 2;
  const out = ride.out * 4 + 3;
  const tail = places[places.length - 1];
  const strip = yOf(gate) - STRIP;
  return {
    places, door, gate, out,
    /** From the path to the last place. */
    enter: [[xOf(gate), yOf(gate)], [xOf(gate), strip], [tail[0], strip], tail],
    /** From the exit back to the path. */
    leave: [exit, [exit[0], yOf(out) - STRIP], [xOf(out), yOf(out)]],
  };
}
