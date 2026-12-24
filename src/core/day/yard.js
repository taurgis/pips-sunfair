/**
 * @file The ways in the yard of a ride. The ride's facts say where the places are (`line`, `door`, `exit`, in
 * tiles from the lot's corner, shared/catalog/yard.js); the ways in from the path and out to it are here. All of it
 * is worked out for the lot as it looks south, and then turned the way the ride looks (shared/catalog/facing.js).
 *
 * In: from the path tile under the right end into the free strip below the lowest row, along it, and straight
 * up to the last place. Out: from the exit straight down the free column at the left.
 */
import { turnPoint } from '../../shared/catalog/index.js';
import { cellAt } from './cells.js';

/** The free strip is so far above the path's edge, and the quarter's middle a quarter tile below it. */
const STRIP = 0.12 + 0.25;

/**
 * @param {import('../../contracts.js').RideSpec} spec as it looks south
 * @param {{ x: number, y: number, face?: number }} ride
 */
export function yardOf(spec, ride) {
  /** @returns {[number, number]} */
  const at = (point) => {
    const [x, y] = turnPoint(point, spec.w, spec.h, ride.face);
    return [ride.x + x, ride.y + y];
  };
  /* The quarters of the path tiles under the two ends: the north-east one of the way in, the north-west one of the way out. */
  const gateAt = /** @type {[number, number]} */ ([spec.w - 0.25, spec.h + 0.25]);
  const outAt = /** @type {[number, number]} */ ([0.25, spec.h + 0.25]);
  const places = spec.line.map(at);
  const tail = spec.line[spec.line.length - 1];
  const strip = gateAt[1] - STRIP;
  const exit = at(spec.exit);
  return {
    places, door: at(spec.door), gate: cellAt(...at(gateAt)), out: cellAt(...at(outAt)),
    /** How far the last place is above the strip. */
    lead: strip - tail[1],
    /** From the path to the last place. */
    enter: [at(gateAt), at([gateAt[0], strip]), at([tail[0], strip]), places[places.length - 1]],
    /** From the exit back to the path. */
    leave: [exit, at([spec.exit[0], outAt[1] - STRIP]), at(outAt)],
  };
}
