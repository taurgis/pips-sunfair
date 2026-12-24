/** @file From a stroke of a finger to a coaster. A stand-in until package CO, which defines `Track`. */

/**
 * @param {[number, number][]} line in tiles
 * @param {import('../../contracts.js').Park} [_park]
 * @returns {{ ok: true, points: number[], low: number[], round: number } | { ok: false, why: 'too-short' }}
 *   `points`: x, y and height of each point, in sixteenths of a tile
 */
export function trackOf(line, _park) {
  if (line.length < 8) return { ok: false, why: 'too-short' };
  const points = line.flatMap(([x, y]) => [Math.round(x * 16), Math.round(y * 16), 16]);
  return { ok: true, points, low: [], round: line.length * 4 };
}

/** @returns {{ x: number, y: number, height: number }} where the train is at `k`, 0 to 1 round the track */
export function trainAt(track, k) {
  const count = track.points.length / 3;
  const i = Math.floor((((k % 1) + 1) % 1) * count) * 3;
  return { x: track.points[i] / 16, y: track.points[i + 1] / 16, height: track.points[i + 2] / 16 };
}
