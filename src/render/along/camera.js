/**
 * @file One camera for both worlds. With `p` 0 it is the slanted view of the pixel park, to the pixel; with `p` 1 over a
 * distance it is an eye in the park. In between it goes over without a cut. The picture never tilts, but on a piece
 * where the car goes upside down or round and round (`axes`, turned.js).
 * Places are x, height, y in tiles. Pure.
 */
import { TILE_H, TILE_W } from '../../shared/iso.js';

/** Large pixels on the screen for one tile across the view, 64 over the square root of 2. */
export const K = Math.hypot(TILE_W, TILE_H * 2) / 2;
/** The view of the pixel park: from 30 degrees above, looking towards -x and -y. */
export const ISO = Object.freeze({ yaw: -Math.PI * 0.75, pitch: -Math.PI / 6 });
/** How far ahead of the eyes the point lies that the camera turns about. */
export const AHEAD = 1.2;
/** How far behind the middle of an ortho picture anything can stand. */
const BACK = 90;

const ease = (x) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * t * (t * (t * 6 - 15) + 10);
};
const mix = (a, b, f) => a + (b - a) * f;
/** So fast the picture turns at most on the way to a seat and back, in radians a second. */
const MOST_TURNING = (44 * Math.PI) / 180;
/** The share of the way over which a turn gets up to speed, and slows down. */
const RAMP = 0.25;
/** How much faster than the mean a turn is in its middle. */
const PEAK = 1 / (1 - RAMP);

/** 0 to 1 at an even speed, with a soft start and end. */
const even = (x) => {
  const t = Math.min(1, Math.max(0, x));
  if (t < RAMP) return (PEAK * t * t) / (2 * RAMP);
  if (t > 1 - RAMP) return 1 - (PEAK * (1 - t) * (1 - t)) / (2 * RAMP);
  return PEAK * (t - RAMP / 2);
};

/**
 * How far round it is, the short way, from the view of the pixel park to `yaw`. A view that was turned a quarter
 * (`Painter.side`) looks at the park from a quarter the other way round.
 * @param {number} yaw radians @param {number} [side] 0 to 3
 */
export function swing(yaw, side = 0) {
  const round = 2 * Math.PI;
  const d = yaw - ISO.yaw + (side * Math.PI) / 2;
  return d - Math.round(d / round) * round;
}

/** So long the way takes: `usual` seconds, longer where the picture has far to turn. */
export const flightSeconds = (usual, yaw, side = 0) => Math.max(usual, (Math.abs(swing(yaw, side)) * PEAK) / MOST_TURNING);
/** The upright opening of the view from a seat: wider on a screen that stands upright. */
export const seatFov = (width, height) => ((width >= height ? 62 : 74) * Math.PI) / 180;

/**
 * @typedef {{ x: number, h: number, y: number, yaw: number, pitch: number, axes?: { f: number[], u: number[], r: number[] }|null }} Eye
 * `yaw` 0 looks to +y, a quarter turn
 * to +x, in radians; `pitch` above 0 looks up
 * @typedef {{
 *   c: number[], f: number[], r: number[], u: number[], half: number, p: number, yaw: number, pitch: number
 * }} View  `c` the point looked at, `f` forward, `r` right, `u` up; `half` half the picture's height in tiles at `c`;
 * `p` 1 over the distance of the eye from `c`, 0 for none
 */

/** @param {number[]} c @returns {View} */
function viewOf(c, yaw, pitch, half, p) {
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  return { c, f: [sy * cp, sp, cy * cp], r: [-cy, 0, sy], u: [-sp * sy, cp, -sp * cy], half, p, yaw, pitch };
}

/** The view from a seat. @param {Eye} eye @param {number} fov @returns {View} */
function seatView(eye, fov) {
  const half = AHEAD * Math.tan(fov / 2);
  if (eye.axes) {
    const { f, u, r } = eye.axes;
    return { c: [eye.x + f[0] * AHEAD, eye.h + f[1] * AHEAD, eye.y + f[2] * AHEAD], f, u, r, half, p: 1 / AHEAD, yaw: eye.yaw, pitch: eye.pitch };
  }
  const cp = Math.cos(eye.pitch);
  const c = [
    eye.x + Math.sin(eye.yaw) * cp * AHEAD,
    eye.h + Math.sin(eye.pitch) * AHEAD,
    eye.y + Math.cos(eye.yaw) * cp * AHEAD,
  ];
  return viewOf(c, eye.yaw, eye.pitch, half, 1 / AHEAD);
}

/** Half the height of the pixel park's picture in tiles. @param {number} height of the screen, CSS pixels */
export const isoHalf = (height, zoom) => height / 2 / (zoom * K);

/**
 * On the way from the pixel park to a seat and back.
 * @param {number} e 0 in the pixel park, 1 in the seat
 * @param {{ x: number, y: number, side?: number }} on the tile the pixel park looks at, and the quarter that it is seen
 * from (`Painter.side`)
 * @param {number} half `isoHalf` there
 * @param {Eye} eye where the seat is now
 * @param {number} fov
 * @param {number} [bump] how much steeper it looks down on the way, so that nothing stands in it
 * @returns {View}
 */
export function between(e, on, half, eye, fov, bump = 0.16) {
  if (e >= 1) return seatView(eye, fov);
  const seat = seatView(eye, fov);
  const a = ease(e);
  const turn = even(e);
  // It stays high until it is behind the train.
  const fall = ease(e * 1.35 - 0.35);
  const c = [mix(on.x, seat.c[0], a), mix(0, seat.c[1], a), mix(on.y, seat.c[2], a)];
  const d = swing(seat.yaw, on.side);
  const h = Math.exp(mix(Math.log(half), Math.log(seat.half), a));
  const pitch = mix(ISO.pitch - Math.sin(Math.min(1, e * 1.2) * Math.PI) * bump, seat.pitch, fall);
  return viewOf(c, seat.yaw - d * (1 - turn), pitch, h, Math.tan((fov * a) / 2) / h);
}

/**
 * The numbers for a shader: the matrix column by column, and what turns a depth of the picture back into tiles.
 * Depth runs along the view from `near` to `far`, counted from the point looked at.
 * @param {View} v @param {number} aspect width over height
 * @param {Float32Array} m 16 numbers
 */
export function matrixOf(v, aspect, m, far = BACK) {
  // The nearest that is drawn is a twentieth of the way from the eyes, and never further back than `BACK`: with the
  // eyes far off, a near plane beside them leaves all depths at the far end, and the whole park is taken for sky.
  const near = v.p > 1e-4 ? Math.max(-1 / v.p + Math.max(0.06, 0.05 / v.p), -BACK) : -BACK;
  const a = (2 + v.p * (near + far)) / (far - near);
  const b = 1 + v.p * far - a * far;
  const sx = 1 / (v.half * aspect);
  const sy = 1 / v.half;
  const { c, f, r, u, p } = v;
  for (let i = 0; i < 3; i++) {
    m[i * 4] = r[i] * sx;
    m[i * 4 + 1] = u[i] * sy;
    m[i * 4 + 2] = f[i] * a;
    m[i * 4 + 3] = f[i] * p;
  }
  m[12] = -(c[0] * m[0] + c[1] * m[4] + c[2] * m[8]);
  m[13] = -(c[0] * m[1] + c[1] * m[5] + c[2] * m[9]);
  m[14] = -(c[0] * m[2] + c[1] * m[6] + c[2] * m[10]) + b;
  m[15] = -(c[0] * m[3] + c[1] * m[7] + c[2] * m[11]) + 1;
  return { a, b, near, far };
}

/** How far before (+) or behind the point looked at a place lies, along the view. @param {View} v */
export const depthOf = (v, x, h, y) => (x - v.c[0]) * v.f[0] + (h - v.c[1]) * v.f[1] + (y - v.c[2]) * v.f[2];

/**
 * Can a ball be seen? Gives how many pixels of a picture `high` pixels high one tile is there, 0 when out of view.
 * @param {View} v @param {number} aspect @param {number} high
 */
export function seen(v, aspect, high, x, h, y, radius) {
  const dx = x - v.c[0];
  const dh = h - v.c[1];
  const dy = y - v.c[2];
  const d = dx * v.f[0] + dh * v.f[1] + dy * v.f[2];
  const w = 1 + v.p * d;
  // behind the eyes
  if (w + v.p * radius <= 0.02) return 0;
  const reach = Math.max(w, 0.05) * v.half;
  const across = Math.abs(dx * v.r[0] + dh * v.r[1] + dy * v.r[2]);
  const up = Math.abs(dx * v.u[0] + dh * v.u[1] + dy * v.u[2]);
  const grow = radius * (1 + v.p * v.half * Math.max(1, aspect));
  if (across > reach * aspect + grow || up > reach + grow) return 0;
  return high / 2 / reach;
}
