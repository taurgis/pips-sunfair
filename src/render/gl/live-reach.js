/**
 * @file Where the parts of a ride stand and reach in the picture that is drawn, on the island as it is turned, and the
 * light that the ride gives in the evening (live.js).
 */
import { HEIGHT_PX } from '../../shared/iso.js';
import { BALL } from './live-cull.js';
import { findShapes } from './live-list.js';
import { poseOf, turnPose } from './live-poses.js';
import { POSE } from './live-shaders.js';

/**
 * Puts the matrix of every part of `ride` into `poses`, turned to the view, and into `box` where they reach from the
 * middle of the ride, in pixels as drawn; false while no shape is here.
 * @param {Float32Array} poses long enough for them @param {Float32Array} box left, top, right, bottom
 * @param {any} ride @param {any[]} parts @param {any} shapes @param {number} scale
 * @param {{ quarters: number, cos: number, sin: number }} turned of the view (view.js)
 */
export function reach(poses, box, ride, parts, shapes, scale, turned) {
  box[0] = box[1] = Infinity;
  box[2] = box[3] = -Infinity;
  let any = false;
  for (let i = 0; i < ride.count; i++) {
    const part = parts[ride.from + i];
    findShapes(part, shapes);
    const at = (ride.from + i) * POSE * 4;
    poseOf(poses, at, part);
    if (turned.quarters) turnPose(poses, at, turned.cos, turned.sin);
    if (!part.shape) continue;
    any = true;
    const { 0: a, 1: b, 2: c } = part.shape.centre; // not as a list: that makes something each time
    const x = poses[at] * a + poses[at + 1] * b + poses[at + 2] * c + poses[at + 3];
    const h = poses[at + 4] * a + poses[at + 5] * b + poses[at + 6] * c + poses[at + 7];
    const z = poses[at + 8] * a + poses[at + 9] * b + poses[at + 10] * c + poses[at + 11];
    const sx = (x - z) * 32 * scale;
    const sy = ((x + z) * 16 - h * HEIGHT_PX) * scale;
    const r = part.shape.radius * BALL * scale;
    box[0] = Math.min(box[0], sx - r);
    box[1] = Math.min(box[1], sy - r);
    box[2] = Math.max(box[2], sx + r);
    box[3] = Math.max(box[3], sy + r);
  }
  return any;
}

/**
 * The light of a ride in the evening, into the rows of a list of glows: low over the lowest of what moves, so the ground
 * before it gets as much as behind. `back`: from the turned island to the park, where the glow is given.
 * @param {{ add: Function }} rows @param {any} ride its middle on the turned island in `sx`, `sy` @param {any[]} parts
 * @param {Float32Array} box as `reach` left it @param {number} scale @param {(x: number, y: number) => number[]} back
 */
export function warm(rows, ride, parts, box, scale, back) {
  let low = parts[ride.from].height;
  for (let i = 1; i < ride.count; i++) low = Math.min(low, parts[ride.from + i].height);
  const height = Math.max(0, low) + 0.4;
  const across = (box[0] + box[2]) / 2 / (64 * scale);
  const wide = ((box[2] - box[0]) * 0.58) / (32 * scale);
  const up = -box[1] - height * HEIGHT_PX * scale;
  const tall = Math.max(wide * 0.75, (up * 1.05) / (32 * scale));
  const [x, y] = back(ride.sx + across, ride.sy - across);
  rows.add(x, height, y, wide, 0.9, tall, 0);
}
