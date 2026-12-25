/**
 * @file The sea serpent (docs/loops.md): two half loopings that face away from each other, each with a half turn of the
 * rails, so that the train goes on the way it came. Up into the first, upside down at the top, upright in the dip between
 * the two, upside down again at the second top, and down. Seen from the front it is the two humps of a sea serpent.
 */
import { atan2, clamp, cos, sin, TAU } from './maths.js';
import { soft } from './twists.js';

const { sqrt } = Math;

const DS = 0.05; // tiles between two places of a curve
const HIGH = 3.36; // the height of the marks below
/** The way of the first half, as marks `[along, aside, up]` of a smooth line. The second half is the same turned about. */
const HALF = [
  [-2.4, -1.35, 0], [-1.2, -1.35, 0], [0, -1.35, 0], [1.75, -1.35, 0], [2.92, -1.35, 1.1], [2.97, -1.35, 2.38], [2.12, -1.35, 3.3],
  [0.97, -1.23, 3.43], [0.08, -1.24, 3.04], [-0.39, -1.08, 2.26], [-1.01, 0, 1.56],
];
const MIDDLE = HALF[HALF.length - 1];
const MARKS = [...HALF, ...HALF.slice(0, -1).reverse().map(([g, l, z]) => [2 * MIDDLE[0] - g, -l, z])];
const LEAD = 3.6; // tiles over which the way moves aside before it, and back after it
const EARLY = 2.4; // tiles before a top that the rails begin to turn, and after the other that they are done

const unit = (v) => {
  const l = sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** `u` made square to the way `t`. */
const square = (u, t) => {
  const on = dot(u, t);
  return unit([u[0] - on * t[0], u[1] - on * t[1], u[2] - on * t[2]]);
};

/** The smooth line past the marks (a cubic B-spline), in places `DS` apart. */
function smoothed(marks) {
  const at = (i) => marks[clamp(i, 0, marks.length - 1)];
  const fine = [];
  for (let i = -2; i < marks.length; i++) {
    for (let k = 0; k < 20; k++) {
      const t = k / 20;
      const u = 1 - t;
      const w = [u * u * u / 6, (3 * t * t * t - 6 * t * t + 4) / 6, (-3 * t * t * t + 3 * t * t + 3 * t + 1) / 6, t * t * t / 6];
      fine.push([0, 1, 2].map((d) => w[0] * at(i - 1)[d] + w[1] * at(i)[d] + w[2] * at(i + 1)[d] + w[3] * at(i + 2)[d]));
    }
  }
  fine.push(marks[marks.length - 1]);
  const sums = [0];
  for (let k = 1; k < fine.length; k++) {
    const [a, b] = [fine[k - 1], fine[k]];
    sums.push(sums[k - 1] + sqrt((b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1]) + (b[2] - a[2]) * (b[2] - a[2])));
  }
  const long = sums[sums.length - 1];
  const count = Math.ceil(long / DS);
  let i = 0;
  return Array.from({ length: count + 1 }, (_, q) => {
    const s = long * q / count;
    while (i < fine.length - 2 && sums[i + 1] < s) i++;
    const f = (s - sums[i]) / (sums[i + 1] - sums[i] || 1);
    return fine[i].map((v, d) => v + (fine[i + 1][d] - v) * f);
  });
}

/** 0 to 1 at an even rate, that comes and goes softly over a fifth at each end. */
function turning(t) {
  const v = clamp(t, 0, 1);
  if (v < 0.2) return v * v / 0.32;
  if (v > 0.8) return 1 - (1 - v) * (1 - v) / 0.32;
  return (v - 0.1) / 0.8;
}

/** Where up is at each place: carried along the way as a car would carry it, and turned with the rails. */
function upsOf(places) {
  const n = places.length;
  const ways = places.map((_, i) => {
    const [a, b] = [places[Math.max(0, i - 1)], places[Math.min(n - 1, i + 1)]];
    return unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
  });
  let last = [0, 0, 1];
  const carried = ways.map((t) => (last = square(last, t)));
  /** How far the rails are turned at place `i` where a car stands upright there, taking the turn nearest to `from`. */
  const upright = (i, from) => {
    const want = square([0, 0, 1], ways[i]);
    const angle = atan2(dot(cross(carried[i], want), ways[i]), dot(carried[i], want));
    return angle - TAU * Math.floor((angle - from) / TAU + 0.5);
  };
  const mid = (n - 1) / 2;
  const top = (from, to) => places.reduce((best, p, i) => (i >= from && i <= to && p[2] > places[best][2] ? i : best), Math.floor(from));
  const [first, second] = [top(0, mid) - EARLY / DS, top(Math.ceil(mid), n - 1) + EARLY / DS];
  const half = upright(Math.round(mid), 0);
  const whole = upright(n - 1, half);
  return carried.map((u, i) => {
    const roll = i <= mid ? half * turning((i - first) / (mid - first)) : half + (whole - half) * turning((i - mid) / (second - mid));
    const side = cross(ways[i], u);
    const [c, s] = [cos(roll), sin(roll)];
    return [u[0] * c + side[0] * s, u[1] * c + side[1] * s, u[2] * c + side[2] * s];
  });
}

const spot = (g, l, z, up) => ({ g, l, z, roll: 0, loop: null, up });
const UPRIGHT = [0, 0, 1];

/** Level way that moves `by` tiles aside over `long` tiles, from `l` at `from` along. */
function aside(from, l, by, long) {
  const count = Math.ceil(long / DS);
  return Array.from({ length: count }, (_, i) => spot(from + long * (i + 1) / count, l + by * soft((i + 1) / count), 0, UPRIGHT));
}

/**
 * A sea serpent `high` high, as places of a curve.
 * @returns {import('./pieces.js').Spot[]}
 */
export function serpent(high) {
  const k = high / HIGH;
  const places = smoothed(MARKS.map(([g, l, z]) => [g * k, l * k, z * k]));
  const ups = upsOf(places);
  const wide = -places[0][1];
  const lead = LEAD * k;
  const start = places[0][0];
  const body = places.map(([g, l, z], i) => spot(g - start + lead, l, z, ups[i]));
  const end = body[body.length - 1];
  return [spot(0, 0, 0, UPRIGHT), ...aside(0, 0, -wide, lead), ...body.slice(1), ...aside(end.g, end.l, -end.l, lead)];
}
