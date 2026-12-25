/**
 * @file The swing boat (docs/rides/swing-boat.md): where its boat and its riders are at a moment. Pure numbers, which
 * the models in art/models/rides/ read too. Places are as in ./form.js: tiles from the middle of the ride, x to the
 * right and down on the screen, y to the left and down. The boat swings in the plane of x and the height, about an
 * axle that lies along y. A swing is in turns, counterclockwise as seen from the front: the keel goes to +x.
 */
import { RIDES } from '../../shared/catalog/rides/index.js';
import { friendPart, GET_OFF, GET_ON, livePart, lotOf, partList, rideShow, speedOf, turn01 } from './form.js';

const TAU = Math.PI * 2;
const spec = RIDES['swing-boat'];

/** The height of the axle. The keel is an arc round it, so the boat passes its tyre at the same gap every time. */
export const AXLE = 2.15;
export const KEEL = 1.79;
/** Half the length and the width of the boat. Its ends narrow from `TAPER` to `TIP` wide. */
export const BOAT = Object.freeze({ reach: 1.15, half: 0.38, taper: 1.1, tip: 0.1 });
/** The height of the keel, of the rim and of a bench at `x` of the boat at rest. */
export const keelY = (x) => AXLE - Math.sqrt(KEEL * KEEL - x * x);
export const rimY = (x) => 0.66 + 0.36 * (x / BOAT.reach) ** 2;
export const benchY = (x) => rimY(x) - 0.14;
/** Half the width of the boat at `x`. */
export const halfAt = (x) => {
  const over = Math.max(0, Math.abs(x) - BOAT.taper) / (BOAT.reach - BOAT.taper);
  return BOAT.half - (BOAT.half - BOAT.tip) * over;
};
/** The two rods hang from the axle to the curl of each end, in the middle, above the heads of everybody. */
export const ROD = Object.freeze({ x: 1.19, height: 1.47, r: 0.026 });
/** The five benches: where, and which way their riders look (a quarter is +x). Three look to the bow, two to the stern. */
export const ROWS = Object.freeze([-0.86, -0.43, 0, 0.47, 0.9]);
export const facing = (row) => (row < 3 ? 0.25 : 0.75);
/** Two side by side on a bench, this far from the middle. Seat n: bench n >> 1; even n at the back, odd at the front. */
export const ASIDE = 0.2;
export const sideOf = (n) => (n % 2 ? 1 : -1);
/** The two A-frames: how far in front of and behind the middle, where their feet are, and how thick a leg is. */
export const LEG = Object.freeze({ depth: 0.93, foot: 1.15, r: 0.06 });
/** A step along each side of the boat to climb in from. Somebody hops up onto it at its end, from `from` to `to`. */
export const STEP = Object.freeze({ height: 0.3, inner: 0.45, outer: 0.82, x: 1.05, from: 1.68, to: 1.2 });
/** How far over the rim somebody keeps while they climb over it. */
const OVER = 0.04;
/** Where somebody walks on a step, and how far out in x they go round the ends of the boat. */
export const AISLE = 0.63;
export const ROUND_END = 1.4;

/* ------------------------------------------------------------------ the swing */

/** The seconds of the time in which the boat swings, and one swing there and back. */
export const SECONDS = (spec.round - GET_ON - GET_OFF) * 0.6;
export const PERIOD = 4.5;
/** How wide each half swing goes, in degrees: two small ones, four at the widest, and out again. */
const PEAKS = Object.freeze([15, 15, 30, 30, 40, 40, 40, 40, 30, 15]);
export const MOST = 40 / 360;
/** When the last of it has died away, in seconds. */
const STILL = 23.6;
/** [second, degrees] that the width passes through. */
const WIDTHS = [[0, 0], ...PEAKS.map((deg, i) => [(i + 0.5) * (PERIOD / 2), deg]), [STILL, 0], [SECONDS, 0]];
const step = (s) => s * s * (3 - 2 * s);

function widthAt(sec) {
  let i = 1;
  while (i < WIDTHS.length - 1 && sec > WIDTHS[i][0]) i++;
  const [a, from] = WIDTHS[i - 1];
  const [b, to] = WIDTHS[i];
  return (from + (to - from) * step(Math.max(0, Math.min(1, (sec - a) / (b - a))))) / 360;
}

/** The swing at `sec` of the moving, in turns. Calm: half as wide. */
export function swingAt(sec, calm) {
  if (sec <= 0 || sec >= SECONDS) return 0;
  return widthAt(sec) * Math.sin((sec / PERIOD) * TAU) * (calm ? 0.5 : 1);
}
export const swing = (k, calm) => swingAt(k * SECONDS, calm);

/** A rider sits a little against the swing, and later than the boat: this much of where it was this long ago. */
const AGAINST = 0.18;
const LATE = 0.35;
export const leanOf = (k, calm) => swing(k, calm) - AGAINST * swingAt(k * SECONDS - LATE, calm);

/** A point [x, height] of the boat at rest, when it swings by `a` turns, into `out`. */
export function swung(out, x, height, a) {
  const c = Math.cos(a * TAU);
  const s = Math.sin(a * TAU);
  const up = height - AXLE;
  out[0] = x * c - up * s;
  out[1] = AXLE + x * s + up * c;
  return out;
}

/* ------------------------------------------------------------------ the seats */

const place = [0, 0];
const at = [0, 0, 0, 0, 0, 0];
function seat(n, k, round, calm) {
  const row = n >> 1;
  const turn = facing(row);
  const a = k < 0 ? 0 : swing(k, calm);
  const lean = k < 0 ? 0 : leanOf(k, calm);
  swung(place, ROWS[row], benchY(ROWS[row]), a);
  at[0] = place[0];
  at[1] = ASIDE * sideOf(n);
  at[2] = place[1];
  at[3] = turn;
  at[4] = -lean * Math.sin(turn * TAU);
  at[5] = lean * Math.cos(turn * TAU);
  return at;
}

/* ------------------------------------------------------------------ the way on and off */

/** A way along corners [x, y, height, hop over the stretch to it], with the look of the walk. */
function along(points, turn) {
  const lengths = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1], p[2] - points[i][2]));
  const length = lengths.reduce((sum, l) => sum + l, 0);
  return {
    length,
    at(u, out) {
      let far = Math.max(0, Math.min(1, u)) * length;
      let i = 0;
      while (i < lengths.length - 1 && far > lengths[i]) far -= lengths[i++];
      const a = points[i];
      const b = points[i + 1];
      const s = lengths[i] ? Math.min(1, far / lengths[i]) : 1;
      out[0] = a[0] + (b[0] - a[0]) * s;
      out[1] = a[1] + (b[1] - a[1]) * s;
      out[2] = a[2] + (b[2] - a[2]) * s + Math.sin(s * Math.PI) * (b[3] ?? 0);
      // Climbing straight up or down they keep looking the way they went.
      const from = b[0] === a[0] && b[1] === a[1] && i ? points[i - 1] : a;
      out[3] = turn01(Math.atan2(b[0] - from[0], b[1] - from[1]) / TAU);
      // Over the side of the boat, and round to face the way of the bench.
      if (i === lengths.length - 1) out[3] = turn;
      return out;
    },
  };
}

/**
 * The walk of seat `n`: who sits at the front climbs in from the step at the front, who sits at the back walks round
 * the end of the boat and climbs in from the step at the back. So nobody climbs over anybody. In by the right end,
 * out by the left, and the farthest bench from the door is filled first.
 */
function path(side, to, n) {
  const lot = lotOf(spec);
  const [gx, gy] = side === 'in' ? lot.door : lot.exit;
  const end = side === 'in' ? 1 : -1;
  const z = sideOf(n);
  const x = to[0];
  const points = [[gx, gy, 0]];
  if (z > 0) points.push([end * STEP.from, AISLE, 0]);
  else points.push([end * STEP.from, AISLE + 0.04, 0], [end * ROUND_END, AISLE, 0], [end * ROUND_END, -AISLE, 0]);
  // Up onto the step, along it, straight up over the rim, across and down onto the bench.
  const over = rimY(x) + OVER;
  points.push(
    [end * STEP.to, z * AISLE, STEP.height + OVER], [x, z * AISLE, STEP.height],
    [x, z * AISLE, over], [x, z * ASIDE, over, OVER], [x, z * ASIDE, to[2]],
  );
  return along(points, to[3]);
}

/* ------------------------------------------------------------------ the parts that move */

const out = partList(2);

function parts(k, round, calm) {
  livePart(out[0], 'swing-boat-hull', 0, 0, AXLE, 0, 0, turn01(k < 0 ? 0 : swing(k, calm)));
  friendPart(out[1], lotOf(spec), k, calm);
  return out;
}

export default rideShow({
  kind: 'swing-boat',
  speed: (k) => speedOf(k, 2 * PERIOD / SECONDS, 1.5 * PERIOD / SECONDS),
  parts,
  seat,
  on: () => 0,
  way: { spec, path },
});
