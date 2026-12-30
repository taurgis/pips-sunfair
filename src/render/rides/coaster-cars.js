/**
 * @file Where the cars of a train on a drawn track are, a coaster's six or a ferry's two halves: each on its two axles,
 * so that its wheels stay on the rails over a top and through a dip, turned, sloped and leaning as the track under it.
 * Pure numbers.
 */
import { frontAfter } from '../../core/coaster/index.js';
import { CARS } from '../../core/coaster/rules.js';
import { placeAt, poseAt } from '../../core/coaster/shape.js';
import { sortOf } from '../../core/coaster/sorts.js';

export { CARS };

const TAU = Math.PI * 2;
/** The shape of each car, from the front: the one with the face leads and the one with the lamp is last. */
export const CAR_SHAPES = Object.freeze(['0', '1', '2', '1', '2', '3']);

/** A part of a whole turn, 0 to 1, and -0.5 to 0.5. */
const round = (u) => u - Math.floor(u);
const half = (u) => u - Math.round(u);

const ahead = [0, 0, 0, 0];
const behind = [0, 0, 0, 0];
const pose = [0, 0, 0, 0, 0, 0];

/**
 * Car `i` when the train has been under way for the share `k` of its time (below 0: it stands), into `out`: x, y,
 * height (of the middle of the rails), turn (0 looks to +y), pitch (nose down) and roll, all three 0 to 1 round. x
 * and y are tiles of the island.
 * @param {import('../../contracts.js').Track} track
 * @param {number[]} out
 * @param {number} [front] how far along the first car is, when it is known already
 */
export function carAt(track, i, k, out, front = frontOf(track, k)) {
  const { gap, axle } = sortOf(track);
  const s = front - i * gap;
  placeAt(track, s + axle, ahead);
  placeAt(track, s - axle, behind);
  const [dx, dy, dh] = [ahead[0] - behind[0], ahead[1] - behind[1], ahead[2] - behind[2]];
  out[0] = (ahead[0] + behind[0]) / 2;
  out[1] = (ahead[1] + behind[1]) / 2;
  out[2] = (ahead[2] + behind[2]) / 2;
  if (track.frames) {
    // upright or upside down, no slope tells which way a car looks: the rails say it themselves
    poseAt(track, s, pose);
    out[3] = round(pose[3] / TAU);
    out[4] = half(-pose[4] / TAU);
    out[5] = half(pose[5] / TAU);
    return out;
  }
  out[3] = (Math.atan2(dx, dy) / TAU + 1) % 1;
  out[4] = -Math.atan2(dh, Math.hypot(dx, dy)) / TAU;
  out[5] = Math.atan((ahead[3] + behind[3]) / 2) / TAU;
  return out;
}

/** How far along the first car is at `k`: ask once for a whole train. */
export function frontOf(track, k) {
  return k < 0 ? sortOf(track).head : frontAfter(track, k);
}
