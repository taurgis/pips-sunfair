/**
 * @file A stall is two tiles: the stall, and in front of it where people stand. The path runs below that.
 * At most three stand side by side at the counter, and a friend of Pip behind it. Only one body at a time
 * moves in front of a stall, so nobody has to squeeze past.
 */
import { N, xyOf } from '../../shared/iso.js';

const ACROSS = [0.15, 0.85, 0.5];

/**
 * @param {import('../../contracts.js').Thing} thing
 * @param {import('../../contracts.js').ThingSpec} spec
 */
export function createStall(thing, spec) {
  const front = thing.front ?? thing.tile + N;
  const gate = thing.gate !== undefined && thing.gate !== front ? thing.gate : front + N;
  const [x, f] = xyOf(front);
  const g = xyOf(gate)[1];
  const lane = f + 0.75;
  const inCell = gate * 4 + 2;
  const outCell = gate * 4 + 3;
  const spots = ACROSS.slice(0, Math.min(spec.spots ?? 3, 3)).map((dx) => [x + dx, f + 0.25]);
  const friend = [x + 0.5, f - 0.25];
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
    /** For each place at the counter: the tick from which it is free again. */
    freeAt: spots.map(() => -1),
    inCell, outCell,
    enter: (spot) => [[x + 0.75, g + 0.25], [x + 0.75, lane], [spot[0], lane], spot],
    leave: (spot) => [spot, [spot[0], lane], [x + 0.25, lane], [x + 0.25, g + 0.25]],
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
