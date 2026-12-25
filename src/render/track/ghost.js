/**
 * @file A coaster that is not there yet, under the finger: its two rails and ties at their height, solid with a light
 * edge as the rails of the train have, and now and then a thin drop to the ground, so that the hills read. Cheap, since
 * it is made again while the finger goes on.
 */
import { createTris } from '../gl/tris.js';
import { GAUGE, RAIL_HALF } from '../../core/coaster/shape.js';
import { frameAt } from './frame.js';
import { add, createBrush } from './ribbon.js';

/** The light edge of what lies under a finger, as the rails of the train have it. */
const LIT = '#fffdf2';
const RIM = 0.055;
/** A tie and a drop every so many tiles of track. */
const TIE = 0.75;
const DROP = 3;
/** Lower than this a drop says nothing. */
const HIGH = 1.8;

/**
 * @param {import('../../contracts.js').Track|import('../../contracts.js').Track[]} track
 * @param {ReturnType<typeof import('./colours.js').coloursOf>} c
 * @returns {Float32Array} for `Painter.lines`
 */
export function layGhost(track, c) {
  const tris = createTris();
  for (const one of Array.isArray(track) ? track : [track]) lay(createBrush(tris), one, c);
  return tris.data();
}

function lay(brush, track, c) {
  const { n, step, x, y, h } = track;
  const sides = [[], []];
  /** The two rails beside sample `k`. */
  const beside = (k) => {
    if (track.frames) {
      const { p, right } = frameAt(track, k * step);
      return [add(p, right, -GAUGE), add(p, right, GAUGE)];
    }
    const a = (k + n - 1) % n;
    const b = (k + 1) % n;
    const long = Math.hypot(x[b] - x[a], y[b] - y[a]) || 1;
    const [fx, fy] = [((y[b] - y[a]) / long) * GAUGE, (-(x[b] - x[a]) / long) * GAUGE];
    return [[x[k] - fx, h[k], y[k] - fy], [x[k] + fx, h[k], y[k] + fy]];
  };
  // a segment to a tile: enough for the tightest bend, and half as much to make
  const every = track.frames ? 2 : 4;
  for (let k = 0; k <= (track.open ? n - 1 : n); k += every) beside(k % n).forEach((at, side) => sides[side].push(at));
  // the light first and a little lower, so that the colour lies on it
  for (const rail of sides) brush.rod(rail.map(([u, v, w]) => [u, v - 0.04, w]), RAIL_HALF + RIM, LIT);
  for (let s = 0; s < track.length; s += TIE) {
    const [a, b] = beside(Math.round(s / step) % n);
    brush.rod([a, b], 0.022, c.spine, c.spineInk);
  }
  for (let s = DROP / 2; s < track.length; s += DROP) {
    const k = Math.round(s / step) % n;
    if (h[k] > HIGH) brush.rod([[x[k], h[k] - 0.1, y[k]], [x[k], 0.05, y[k]]], 0.022, LIT, c.postInk);
  }
  for (const rail of sides) brush.rod(rail, RAIL_HALF, c.rail, c.railInk);
}
