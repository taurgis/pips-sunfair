/**
 * @file Three railways from a list, on the land of the home island, so that the picture can be drawn before a
 * finger can lay one: a loop, a line, and one with crossings and a bridge over the sea. Each with its paths.
 */
import { N } from '../../shared/iso.js';
import { entry, haltOf, stepFrom } from './way.js';

/** @typedef {import('../../contracts.js').Train} Train */

/** The way from a first tile through runs of [direction, steps]. A loop's last step leads back into the first tile. */
function wayFrom(start, runs, closed) {
  const steps = runs.flatMap(([dir, n]) => Array.from({ length: n }, () => dir));
  let tile = start;
  const way = [entry(start, closed ? steps[steps.length - 1] : steps[0])];
  for (const dir of closed ? steps.slice(0, -1) : steps) {
    tile = stepFrom(tile, dir);
    way.push(entry(tile, dir));
  }
  return way;
}

/** A stop at place `at` of the way, with its gate: the tile before (-1) or after (1) its platform. */
function stop(way, at, side, end) {
  const { dir, platform } = haltOf({ way, stops: [] }, { at, side, gate: 0 });
  return { at, side, gate: end < 0 ? stepFrom(platform[0], (dir + 4) % 8) : stepFrom(platform[platform.length - 1], dir) };
}

function railway(id, x, y, runs, closed, stops, paths = []) {
  const way = wayFrom(y * N + x, runs, closed);
  const train = {
    id, opens: 0, way, ...(closed ? { closed: /** @type {const} */ (true) } : {}),
    stops: stops.map(([at, side, end]) => stop(way, at, side, end)),
  };
  return { train: /** @type {Train} */ (train), paths: [...train.stops.map((s) => s.gate), ...paths.map(([u, v]) => v * N + u)] };
}

const column = (x, from, to) => Array.from({ length: to - from + 1 }, (_, k) => [x, from + k]);

export const SAMPLES = {
  /** A loop with two stops. */
  loop: railway(1, 9, 52, [[0, 4], [1, 2], [2, 2], [3, 2], [4, 7], [5, 2], [6, 2], [7, 2], [0, 3]], true, [
    [24, -1, -1], [11, -1, 1],
  ]),
  /** A line with a stop at each end. */
  line: railway(2, 17, 41, [[0, 8], [1, 3], [2, 7]], false, [[0, -1, -1], [13, -1, 1]]),
  /** A loop across a path twice, with a piece on a bridge over the sea. */
  crossing: railway(3, 51, 54, [[0, 7], [1, 2], [2, 3], [3, 2], [4, 9], [5, 2], [6, 3], [7, 2], [0, 2]], true,
    [[0, -1, -1], [16, 1, 1]], column(50, 52, 61)),
};
