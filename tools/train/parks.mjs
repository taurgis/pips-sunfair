/**
 * @file Parks of the clip tool with a train in them: laid in the morning or in the middle of the day, and later
 * taken away or changed for one with other rails. Each as the days that follow each other.
 */
import { railGround } from '../../src/core/park/train.js';
import { design } from '../../src/core/train/design.js';
import { markCrossings } from '../../src/core/train/ground.js';
import { worldOf } from '../../src/core/world/index.js';
import { finish, strokeOf } from '../../tests/core/train/strokes.js';
import { makePark } from '../clip/parks.mjs';

/** @typedef {import('../../src/contracts.js').DayInput} DayInput */

/**
 * The park with a train from the first stroke of a program child that gives one, or null.
 * @param {DayInput} input
 * @returns {DayInput|null}
 */
export function withTrain(input, seed, at = 0, id = 900) {
  const state = /** @type {any} */ ({ ...input, trains: [], paths: new Map(input.paths.map(([tile, opens]) => [tile, { opens }])) });
  const world = worldOf(input.island);
  for (let k = 0; k < 6; k++) {
    const ground = { ...railGround(state, world), line: strokeOf(seed * 13 + k) };
    markCrossings(ground.ground, ground.barred);
    const { made } = finish(design(ground));
    if (!made.ok) continue;
    const train = { id, way: made.way, stops: made.stops, ...(made.closed ? { closed: /** @type {const} */ (true) } : {}), opens: at, since: input.day };
    const have = new Set(input.paths.map(([tile]) => tile));
    const ways = made.ways.filter((tile) => !have.has(tile)).map((tile) => /** @type {[number, number, number]} */ ([tile, at, 1200]));
    return { ...input, paths: [...input.paths, ...ways].sort((a, b) => a[0] - b[0]), trains: [train] };
  }
  return null;
}

/**
 * A park, then the same with a train laid in it, and then with that train taken away or laid anew.
 * @returns {{ at: number, input: DayInput }[]}
 */
export function trainPark(seed) {
  const things = { icecream: 2, drinks: 2, toilet: 1, bin: 3, bench: 3, tree: 3 };
  const plain = makePark({ rides: 2 + (seed % 11), seed, things, kind: ['plain', 'warm', 'rain'][seed % 3] });
  const at = seed % 4 === 0 ? 0 : 100 + ((seed * 137) % 800);
  const laid = withTrain(plain, seed, at);
  if (!laid?.trains) return [{ at: 0, input: plain }];
  const days = [{ at: 0, input: plain }, { at, input: laid }];
  const later = at + 50 + ((seed * 71) % 500);
  const gone = { ...laid.trains[0], until: later };
  const other = seed % 2 ? null : withTrain(plain, seed + 500, later, 901);
  if (!other?.trains) {
    days.push({ at: later, input: { ...laid, trains: [gone] } });
  } else {
    const have = new Set(laid.paths.map(([tile]) => tile));
    const ways = other.paths.filter(([tile, from]) => from === later && !have.has(tile));
    days.push({ at: later, input: { ...laid, paths: [...laid.paths, ...ways].sort((a, b) => a[0] - b[0]), trains: [gone, other.trains[0]] } });
  }
  return days;
}
