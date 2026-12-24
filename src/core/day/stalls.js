/**
 * @file A stall is two tiles: the stall, and in front of it where people stand. The path runs below that.
 * Four have a place at the counter, two and two, and a friend of Pip stands behind it. The middle stays
 * free to walk in, and only one body at a time moves there, so nobody has to squeeze past.
 */
import { N, xyOf } from '../../shared/iso.js';
import { xOf, yOf } from './cells.js';

/**
 * Where the four stand, from the corner of the front tile: the two near the counter first. One behind the other
 * they are 0.39 apart, because a standing animal is up to 0.38 deep, though its body in the day is 0.30. Beside
 * the next stall there are 0.38 between them.
 */
const SPOTS = [[0.19, 0.25], [0.81, 0.25], [0.19, 0.64], [0.81, 0.64]];

/**
 * @param {import('../../contracts.js').Thing} thing
 * @param {import('../../contracts.js').ThingSpec} spec
 */
export function createStall(thing, spec) {
  const front = thing.front ?? thing.tile + N;
  const gate = thing.gate !== undefined && thing.gate !== front ? thing.gate : front + N;
  const [x, f] = xyOf(front);
  const gx = xyOf(gate)[0];
  /** The strip along the bottom of the front tile, where everybody walks to the middle. */
  const strip = f + 0.94;
  const middle = x + 0.5;
  /** Where the path meets the front tile: the quarter to come by and to leave by, and the step in from there. */
  const sides = gx === x
    ? { inCell: gate * 4 + 2, outCell: gate * 4 + 3, inAt: x + 0.75, outAt: x + 0.25 }
    : gx < x ? { inCell: gate * 4 + 1, outCell: gate * 4 + 1, inAt: x + 0.06, outAt: x + 0.06 }
      : { inCell: gate * 4, outCell: gate * 4, inAt: x + 0.94, outAt: x + 0.94 };
  const { inCell, outCell, inAt, outAt } = sides;
  const come = [xOf(inCell), yOf(inCell)];
  const leave = [xOf(outCell), yOf(outCell)];
  const spots = SPOTS.slice(0, spec.spots ?? 4).map(([dx, dy]) => [x + dx, f + dy]);
  const friend = [middle, f - 0.25];
  const moves = [];
  return {
    thing,
    serves: spec.serves,
    opens: thing.opens,
    until: thing.until,
    spots,
    friend,
    /** The tick from which the friend stands there. */
    friendIn: Infinity,
    inCell, outCell,
    enter: (spot) => [come, [inAt, strip], [middle, strip], [middle, spot[1]], spot],
    leave: (spot) => [spot, [middle, spot[1]], [middle, strip], [outAt, strip], leave],
    quiet(from, to) {
      return moves.every(([a, b]) => b < from || a > to);
    },
    move(from, to) {
      moves.push([from, to]);
    },
    unmove(from, to) {
      const i = moves.findIndex((m) => m[0] === from && m[1] === to);
      if (i >= 0) moves.splice(i, 1);
    },
  };
}
