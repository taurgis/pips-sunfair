/**
 * @file Where the places of a ride lie in its yard. The ride's facts say it (`line`, `door`, `exit`, in
 * tiles from the lot's corner); the ways in from the path and out to it are worked out here.
 *
 * In: from the path tile under the yard straight up, to the last place of the line. Out: from the exit
 * straight down, on a side that no place of the line takes.
 */
import { xOf, yOf } from './cells.js';

const whole = (points) => points.every(([x, y]) => Number.isInteger(x) && Number.isInteger(y));

/**
 * Places for a ride whose facts name only tiles: two rows, to and fro, from the door on the right to the
 * entrance at the right of the lower row, with a free column on the left for the way out.
 * @returns {Pick<import('../../contracts.js').RideSpec, 'line'|'door'|'exit'>}
 */
export function placesFor(spec) {
  const top = spec.front + 0.2;
  const low = Math.max(top, spec.h - 0.5);
  const rows = low - top >= 0.34 ? [top, low] : [low];
  const across = [];
  for (let x = spec.w - 0.25; x >= 0.6 - 0.001; x -= 0.4) across.push(x);
  const line = [];
  rows.forEach((y, row) => (row & 1 ? [...across].reverse() : across).forEach((x) => line.push([x, y])));
  return { line, door: [spec.w - 0.25, spec.front - 0.1], exit: [0.2, top] };
}

/** A step aside in the strip below the yard, when the place is not straight above or below the way. */
const aside = (x, straight, y) => (Math.abs(x - straight) > 0.15 ? [[x, y]] : []);

/**
 * @param {import('../../contracts.js').RideSpec} spec
 * @param {{ x: number, y: number, gate: number, out: number }} ride
 */
export function yardOf(spec, ride) {
  const own = spec.line.length > 3 && !whole(spec.line) ? spec : placesFor(spec);
  /** @returns {[number, number]} */
  const at = ([x, y]) => [ride.x + x, ride.y + y];
  const places = own.line.map(at);
  const door = at(own.door);
  const exit = at(own.exit);
  const gate = ride.gate * 4 + 2;
  const out = ride.out * 4 + 3;
  const tail = places[places.length - 1];
  const lane = (cell) => yOf(cell) - 0.5;
  return {
    places, door, gate, out,
    /** From the path to the last place. */
    enter: [[xOf(gate), yOf(gate)], [xOf(gate), lane(gate)], ...aside(tail[0], xOf(gate), lane(gate)), tail],
    /** From the exit back to the path. */
    leave: [exit, ...aside(exit[0], xOf(out), lane(out)), [xOf(out), lane(out)], [xOf(out), yOf(out)]],
  };
}
