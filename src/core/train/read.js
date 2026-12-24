/**
 * @file A saved train as what the day and the picture need: the line, where it stands at each stop, and where it
 * crosses paths.
 */
import { lineOf } from './curve.js';
import { HALT, PAST } from './constants.js';
import { haltOf, tileIn, tilesOf } from './way.js';

/** @typedef {import('../../contracts.js').Train} Train */

/**
 * `s`: where the front of the engine stands, in tiles along the line. `dir`: the direction of the six rails.
 * @typedef {{ s: number, at: number, side: 1|-1, gate: number, dir: number, rails: number[], platform: number[] }} Halt
 */
/** `from`, `to`: along the line. `from` may be below 0 on a loop, when the crossing lies over its start. */
/** @typedef {{ from: number, to: number, tiles: number[], dir: number }} Crossing */
/**
 * @typedef {{
 *   id: number, closed: boolean, way: number[], line: ReturnType<typeof lineOf>,
 *   tiles: number[], corners: number[], stops: Halt[], crossings: Crossing[],
 * }} Rails
 */

/** The runs of tiles of the way that are path, each as the places of its first and last tile. */
function runsOnPaths(train, paths) {
  const n = train.way.length;
  const runs = [];
  let run = null;
  for (let k = 0; k < n; k++) {
    if (!paths.has(tileIn(train.way[k]))) run = null;
    else if (run) run[1] = k;
    else runs.push(run = [k, k]);
  }
  // On a loop a path over its start is one crossing, not two.
  if (train.closed && runs.length > 1 && runs[0][0] === 0 && runs[runs.length - 1][1] === n - 1) {
    runs[0][0] = runs.pop()[0] - n;
  }
  return runs;
}

function crossingsOf(train, line, paths) {
  const n = train.way.length;
  return runsOnPaths(train, paths).map(([a, b]) => {
    const tiles = [];
    for (let k = a; k <= b; k++) tiles.push(tileIn(train.way[(k + n) % n]));
    const from = a < 0 ? line.mid[a + n] - line.length : line.mid[a];
    return { from: from - 0.5, to: line.mid[b] + 0.5, tiles, dir: train.way[(a + n) % n] % 8 };
  });
}

/**
 * @param {Train} train
 * @param {{ has(tile: number): boolean }} paths the tiles that are a path at some moment
 * @returns {Rails}
 */
export function readTrain(train, paths) {
  const line = lineOf(train.way, Boolean(train.closed));
  const { corners } = tilesOf(train);
  const stops = train.stops.map((stop) => {
    const s = line.mid[(stop.at + HALT - 1) % train.way.length] + PAST;
    return { s: line.closed && s >= line.length ? s - line.length : s, ...stop, ...haltOf(train, stop) };
  });
  return {
    id: train.id, closed: line.closed, way: train.way, line, tiles: train.way.map(tileIn), corners, stops,
    crossings: crossingsOf(train, line, paths),
  };
}
