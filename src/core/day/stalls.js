/**
 * @file A stall is two tiles: the stall, and in front of it where people stand. The path runs below that.
 * Four have a place at the counter, two and two, and a friend of Pip stands behind it. The middle stays
 * free to walk in, and only one body at a time moves there, so nobody has to squeeze past.
 */
import { turnPoint, unturnPoint } from '../../shared/catalog/index.js';
import { N } from '../../shared/iso.js';
import { frontOf, lotOf } from '../park/stays.js';
import { cellAt, xOf, yOf } from './cells.js';

/**
 * Where the four stand, from the corner of the front tile: the two near the counter first. One behind the other
 * they are 0.39 apart, because a standing animal is up to 0.38 deep, though its body in the day is 0.30. Beside
 * the next stall there are 0.38 between them.
 */
const SPOTS = [[0.19, 0.25], [0.81, 0.25], [0.19, 0.64], [0.81, 0.64]];

/**
 * The places of a stall, worked out for one that looks south, in a lot of one tile by two: the stall at (0, 0), the place
 * in front of it from (0, 1). Then turned the way it looks (shared/catalog/facing.js).
 * @param {import('../../contracts.js').Thing} thing
 * @param {import('../../contracts.js').ThingSpec} spec
 */
export function createStall(thing, spec) {
  const front = thing.front ?? frontOf(thing.tile, thing.face);
  const gate = thing.gate !== undefined && thing.gate !== front ? thing.gate : frontOf(front, thing.face);
  const corner = lotOf(thing);
  /** @param {number[]} point of the lot as it looks south @returns {[number, number]} */
  const at = (point) => {
    const [x, y] = turnPoint(/** @type {[number, number]} */ (point), 1, 2, thing.face);
    return [corner.x + x, corner.y + y];
  };
  /** @returns {[number, number]} and back */
  const local = ([x, y]) => unturnPoint([x - corner.x, y - corner.y], 1, 2, thing.face);
  const [gx, gy] = local([(gate % N) + 0.5, Math.floor(gate / N) + 0.5]).map(Math.floor);
  /** The strip along the bottom of the front tile, where everybody walks to the middle. */
  const strip = 1.94;
  const middle = 0.5;
  /** Where the path meets the front tile: the quarter to come by and to leave by, and the step in from there. */
  const sides = gx === 0
    ? { inAt: [gx + 0.75, gy + 0.25], outAt: [gx + 0.25, gy + 0.25], to: [0.75, 0.25] }
    : gx < 0 ? { inAt: [gx + 0.75, gy + 0.75], outAt: [gx + 0.75, gy + 0.75], to: [0.06, 0.06] }
      : { inAt: [gx + 0.25, gy + 0.75], outAt: [gx + 0.25, gy + 0.75], to: [0.94, 0.94] };
  const inCell = cellAt(...at(sides.inAt));
  const outCell = cellAt(...at(sides.outAt));
  const come = [xOf(inCell), yOf(inCell)];
  const leave = [xOf(outCell), yOf(outCell)];
  const spots = SPOTS.slice(0, spec.spots ?? 4).map(([dx, dy]) => at([dx, 1 + dy]));
  const friend = at([middle, 0.75]);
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
    enter: (spot) => [come, at([sides.to[0], strip]), at([middle, strip]), at([middle, local(spot)[1]]), spot],
    leave: (spot) => [spot, at([middle, local(spot)[1]]), at([middle, strip]), at([sides.to[1], strip]), leave],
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
