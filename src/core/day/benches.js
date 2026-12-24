/** @file A bench stands beside a path. Two sit on it, each with their own step onto it. */
import { N, xyOf } from '../../shared/iso.js';
import { xOf, yOf } from './cells.js';

/** The two quarters of the bench tile that touch the path tile, each with the path quarter beside it. */
function sides(tile, gate) {
  const [x, y] = xyOf(tile);
  const [gx, gy] = xyOf(gate);
  if (gy > y) return [[[x + 0.25, y + 0.75], gate * 4 + 3], [[x + 0.75, y + 0.75], gate * 4 + 2]];
  if (gy < y) return [[[x + 0.25, y + 0.25], gate * 4 + 0], [[x + 0.75, y + 0.25], gate * 4 + 1]];
  if (gx > x) return [[[x + 0.75, y + 0.25], gate * 4 + 3], [[x + 0.75, y + 0.75], gate * 4 + 0]];
  return [[[x + 0.25, y + 0.25], gate * 4 + 2], [[x + 0.25, y + 0.75], gate * 4 + 1]];
}

/** @param {import('../../contracts.js').Thing} thing */
export function createBench(thing) {
  const gate = thing.gate ?? thing.tile + N;
  return {
    thing,
    opens: thing.opens,
    until: thing.until,
    seats: sides(thing.tile, gate).map(([seat, cell]) => ({
      cell,
      enter: [[xOf(cell), yOf(cell)], seat],
      leave: [seat, [xOf(cell), yOf(cell)]],
      freeAt: 0,
    })),
  };
}
