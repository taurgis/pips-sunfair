/**
 * @file The eyes on a piece where the rails go upside down or round and round (docs/loops.md). There the look goes along
 * with the car, as a body in its seat does: a look that stayed level would turn about at the top of a looping. In
 * front of the piece and behind it, it goes over into the ordinary look, which is kept level (seat.js). With calm motion
 * nobody goes round: such a piece is seen from beside it. Pure.
 */
const TAU = Math.PI * 2;
/** The pieces with which the eyes turn along. */
const ALONG = new Set(['loop', 'lean', 'serpent', 'overbank', 'curls', 'corkscrew', 'roll', 'helix']);
/** Tiles before and after such a piece over which one look goes over into the other. */
const OVER = 2.6;
/** The eyes in the car: so much above the seat, behind it, and looking down over its nose. */
const UP = 0.86;
const BACK = -0.55;
const DOWN = 0.2;
/** They lean over to Pip and look a little his way, so that his whole head stays in view. */
const LEAN = 0.5;
const TO_PIP = 0.12;
/** From beside a piece: so far off for each tile that it is high, at least, and the eyes so high up in it. */
const BESIDE = 1.35;
const LEAST = 4;
const EYES = 0.55;

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const soft = (x) => x * x * (3 - 2 * x);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => {
  const long = Math.hypot(...a) || 1;
  return a.map((v) => v / long);
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Forward and up of a car, x, height, y. @param {number[]} car `carAt` */
export function axesOf(car) {
  const [turn, pitch, roll] = [car[3] * TAU, car[4] * TAU, car[5] * TAU];
  const [ct, st, cp, sp, cr, sr] = [Math.cos(turn), Math.sin(turn), Math.cos(pitch), Math.sin(pitch), Math.cos(roll), Math.sin(roll)];
  return { f: [st * cp, -sp, ct * cp], u: [st * sp * cr - ct * sr, cp * cr, ct * sp * cr + st * sr] };
}

/** Forward and up of a look that is kept level. */
export function levelAxes(yaw, pitch) {
  const [cp, sp, cy, sy] = [Math.cos(pitch), Math.sin(pitch), Math.cos(yaw), Math.sin(yaw)];
  return { f: [sy * cp, sp, cy * cp], u: [-sp * sy, cp, -sp * cy] };
}

/** Upright on each other again, with what lies to the right (`View` in camera.js). */
export function squared(f, u) {
  const ahead = unit(f);
  const k = dot(u, ahead);
  const up = unit(u.map((v, i) => v - ahead[i] * k));
  return { f: ahead, u: up, r: cross(ahead, up) };
}

/** Turned on by hand, `across` about what is up in the car and `lift` about what lies to the right. */
function looked({ f, u }, across, lift) {
  const { r } = squared(f, u);
  const c = Math.cos(across);
  const s = Math.sin(across);
  const side = f.map((v, i) => v * c - r[i] * s);
  return { f: side.map((v, i) => v * Math.cos(lift) + u[i] * Math.sin(lift)), u: u.map((v, i) => v * Math.cos(lift) - side[i] * Math.sin(lift)) };
}

/** The stretches of a track with which the eyes turn along, tiles. @param {any} track */
export const roundsOf = (track) => (track.pieces ?? []).filter((one) => ALONG.has(one.kind))
  .map((one) => ({ from: one.from * track.step, to: one.to * track.step, top: (one.peak ?? (one.from + one.to) / 2) * track.step }));

/** How much the eyes go along with the car at `s` tiles, 0 to 1. */
export function shareAt(rounds, s) {
  let most = 0;
  for (const { from, to } of rounds) most = Math.max(most, clamp(1 - Math.max(from - s, s - to) / OVER, 0, 1));
  return soft(most);
}

/**
 * The eye where it goes along with the car by `share`: its place, and `axes` for the camera.
 * @param {any} eye as seat.js gives it @param {number[]} car @param {number} share 0 to 1 @param {number} aside of the child's seat
 * @param {(car: number[], aside: number, up: number, ahead: number, out: any) => any} inCar
 * @param {number} [across] looked round by hand @param {number} [lift] @param {number} [tall] how much the screen stands upright
 */
export function goAlong(eye, car, share, aside, inCar, across = 0, lift = 0, tall = 0) {
  const at = inCar(car, aside * LEAN * (1 - tall), UP + tall * 0.1, BACK - tall * 0.18, { x: 0, h: 0, y: 0 });
  for (const key of ['x', 'h', 'y']) eye[key] += (at[key] - eye[key]) * share;
  const own = axesOf(car);
  const [c, d] = [Math.cos(DOWN), Math.sin(DOWN)];
  const tipped = { f: own.f.map((v, i) => v * c - own.u[i] * d), u: own.u.map((v, i) => v * c + own.f[i] * d) };
  const car3 = looked(tipped, across + TO_PIP + tall * 0.1, lift);
  const level = levelAxes(eye.yaw + across, eye.pitch + lift);
  const mix = (a, b) => a.map((v, i) => v + (b[i] - v) * share);
  eye.axes = squared(mix(level.f, car3.f), mix(level.u, car3.u));
  return eye;
}

/** The eye beside a piece, level, for a calm view of the train in it. @param {any} track @param {{ from: number, to: number }} round */
export function beside(track, round, eye) {
  const [a, b] = [Math.round(round.from / track.step), Math.round(round.to / track.step)];
  const sum = { x: 0, y: 0, low: Infinity, high: 0 };
  for (let i = a; i <= b; i++) {
    const k = i % track.n;
    sum.x += track.x[k];
    sum.y += track.y[k];
    sum.low = Math.min(sum.low, track.h[k]);
    sum.high = Math.max(sum.high, track.h[k]);
  }
  const [x, y] = [sum.x / (b - a + 1), sum.y / (b - a + 1)];
  const [p, q] = [a % track.n, b % track.n];
  const way = Math.atan2(track.x[q] - track.x[p], track.y[q] - track.y[p]);
  const far = Math.max(LEAST, (sum.high - sum.low) * BESIDE, Math.hypot(track.x[q] - track.x[p], track.y[q] - track.y[p]) * 0.9);
  // On the inner side of the round, where there is no wood right behind the rails.
  let mx = 0;
  let my = 0;
  for (let i = 0; i < track.n; i++) {
    mx += track.x[i] / track.n;
    my += track.y[i] / track.n;
  }
  const inner = (mx - x) * Math.cos(way) - (my - y) * Math.sin(way) > 0 ? 1 : -1;
  eye.x = x + Math.cos(way) * far * inner;
  eye.y = y - Math.sin(way) * far * inner;
  eye.h = sum.low + (sum.high - sum.low) * EYES;
  eye.yaw = Math.atan2(x - eye.x, y - eye.y);
  eye.pitch = 0;
  eye.axes = null;
  return eye;
}
