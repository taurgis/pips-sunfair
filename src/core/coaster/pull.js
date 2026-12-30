/**
 * @file Pulling a hill of a coaster higher or lower (docs/rides/coaster.md): the line on the ground stays, to the last
 * number, and the heights are laid anew by the same rules, so that everything else follows. Hill 0 is the top of the
 * lift: a higher one has a longer lift and more to give the hills after it. A later hill that is pulled up takes the
 * lift along, or there would be nothing to give it.
 */
import { faultsSteps } from './check.js';
import { heightsFor } from './heights.js';
import { fitsPark } from './fits.js';
import { CEILING, TOP_MIN } from './rules.js';
import { keptOf, sortOf } from './sorts.js';
import { readSteps } from './track.js';

/** A pull that does not fit is tried smaller. */
const PARTS = [1, 0.75, 0.5, 0.25];
/** Less than this at the pulled hill is no change that a child would see. */
const SEEN = 0.12;

/** The height at flat distance `s` of a row of samples. */
const at = (row, step, s) => row[Math.round(s / step) % row.length];

/**
 * The saved points, each higher by what the pull changes at its own place along the line. Where it changes nothing, the
 * track stays as it was saved, to the last number.
 */
function raised(points, before, after, track) {
  const apart = track.length / (points.length / 3);
  return points.map((value, i) => {
    if (i % 3 !== 2) return value;
    const s = (i - 2) / 3 * apart;
    return value + Math.round((at(after, track.step, s) - at(before, track.step, s)) * 16);
  });
}

/** The highest sample near `s`: a hill moves a little along the line when others change. */
function peakAt(hs, step, s) {
  let high = 0;
  for (let d = -1.5; d <= 1.5; d += step) high = Math.max(high, at(hs, step, s + d));
  return high;
}

/**
 * The track with hill `hill` higher (or lower) by `by` tiles, or as far towards that as the rules let it; null when it
 * cannot move at all.
 * @param {number[]|{ points: number[], sort?: 'ferry', shed?: number }} saved as saved
 * @param {number} hill which of `Track.hills`
 * @param {number} by in tiles of height
 * @param {ReturnType<import('./field.js').makeField>} field of the park without this coaster
 * @returns {Generator<void, { points: number[], track: import('../../contracts.js').Track }|null>}
 * @yields {void}
 */
export function* pullSteps(saved, hill, by, field) {
  const points = Array.isArray(saved) ? saved : saved.points;
  const kept = Array.isArray(saved) ? {} : keptOf(saved);
  const read = (now) => readSteps(kept.sort ? { points: now, ...kept } : now);
  field.lay(sortOf(kept), kept.shed ?? 0);
  const track = yield* read(points);
  if (!track.hills[hill]) return null;
  field.setHome(track.station);
  const { x, y } = track;
  // the lift that this track was planned with: the saved points round its top off
  const top = Math.ceil(Math.max(...points.filter((_, i) => i % 3 === 2)) / 4) / 4;
  const before = yield* heightsFor(x, y, top, field);
  if (typeof before === 'string') return null;
  // a long pull that does not fit is also tried as a short one: of a tile, and of half a tile
  const parts = [...new Set([...PARTS, 1 / Math.abs(by), 0.5 / Math.abs(by)])].filter((part) => part <= 1).sort((a, b) => b - a);
  for (const part of parts) {
    // a later hill that is to go up needs more from the lift first: it goes up with it
    const wanted = hill === 0 || by > 0 ? Math.max(TOP_MIN, Math.min(CEILING, top + by * part)) : top;
    const pulls = track.hills.map((_, k) => (k === hill && k ? by * part : 0));
    const after = yield* heightsFor(x, y, wanted, field, pulls);
    if (typeof after === 'string') continue;
    const next = raised(points, before, after, track);
    const made = yield* read(next);
    const moved = hill ? peakAt(made.h, made.step, track.hills[hill].s) - track.hills[hill].height : made.top - track.top;
    if (moved * by <= 0 || Math.abs(moved) < SEEN) continue;
    if ((yield* faultsSteps(made, field)).length) continue;
    // a copy, because what makes way for it is added, and a track that was read is shared
    const laid = { ...made, data: { ...made.data, low: [...made.data.low] } };
    if (fitsPark(laid, track.station, field.site)) return { points: next, track: laid };
  }
  return null;
}
