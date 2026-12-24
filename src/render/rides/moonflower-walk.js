/**
 * @file Who sits where on the Moonflower, and the way there and back: from the gate along the front, up the leaf that
 * serves as a bridge, over the rim onto the turntable, round between the heart and the leaves, and out to the seat.
 * Pure numbers: places are [x, y, height] in tiles from the middle of the ride, x as in the models and y to the front.
 */
import RIDE from '../../shared/catalog/rides/moonflower.js';
import { BRIDGE, DISC, LEAF, AISLE } from './moonflower-stage.js';
import { angleOf, lotOf, turn01, WALK } from './form.js';

const TAU = Math.PI * 2;
export const lot = lotOf(RIDE);

/* ------------------------------------------------------------------ what turns and leans */

/** Three numbers in a row are a row of the matrix; x to the right, height, y to the front. */
const times = (a, b) => {
  const c = Array(9);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) c[3 * i + j] = a[3 * i] * b[j] + a[3 * i + 1] * b[3 + j] + a[3 * i + 2] * b[6 + j];
  return c;
};
const about = {
  /** A turn: 0 looks to +y, a quarter to +x. */
  up: (a) => [Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a)],
  /** Positive: what stands up tips to the front. */
  across: (a) => [1, 0, 0, 0, Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a)],
};
/** The turntable leans by `tilt`, so that what lies toward `lean` goes up, and the horizon of who sits stays. */
function leaning(tilt, lean) {
  const [x, z, s, c] = [Math.cos(lean), -Math.sin(lean), Math.sin(-tilt), Math.cos(tilt)];
  const q = 1 - c;
  return [c + x * x * q, -z * s, x * z * q, z * s, c, -x * s, x * z * q, x * s, c + z * z * q];
}

/**
 * The turntable at this moment of the flower: `at` gives where a place on it is now, `turned` how something stands on
 * it, as `RidePart` wants it, from its own turn on the turntable and a tip to the front.
 * @param {{ rise: number, tilt: number, lean: number, spin: number }} o
 */
export function turntable(o) {
  const lean = leaning(o.tilt, o.lean);
  const floor = DISC.floor + o.rise;
  const all = times(lean, about.up(o.spin));
  return {
    floor,
    /** @param {number} x @param {number} height above the floor of the turntable @param {number} y @param {number[]} out x, y, height */
    at(x, height, y, out) {
      out[0] = all[0] * x + all[1] * height + all[2] * y;
      out[1] = all[6] * x + all[7] * height + all[8] * y;
      out[2] = floor + all[3] * x + all[4] * height + all[5] * y;
      return out;
    },
    /** @returns {number[]} turn, pitch, roll, each 0 to 1 round */
    turned(yaw, tip = 0) {
      let m = times(lean, about.up(o.spin + yaw));
      if (tip) m = times(m, about.across(tip));
      return [
        turn01(Math.atan2(m[2], m[8]) / TAU),
        turn01(-Math.asin(Math.max(-1, Math.min(1, m[5]))) / TAU),
        turn01(Math.atan2(m[3], m[4]) / TAU),
      ];
    },
  };
}

/* ------------------------------------------------------------------ the seats */

/** The leaves in the order in which they fill: those at the back first, so that the way there is free. */
const FILL = [2, 3, 1, 4, 0, 5];
/** How far round leaf `i` lies before the turntable moved. */
export const leafAt = (i) => (LEAF.first + i / LEAF.count) * TAU;
/**
 * Seat n: its leaf and how far beside the middle of the leaf, to its own right. Those who sit beside each other look
 * the same way, and the farthest from the bridge takes their place first.
 */
export const SEATS = Object.freeze(Array.from({ length: 18 }, (_, n) => {
  const leaf = FILL[2 * Math.floor(n / 6) + (n % 2)];
  const place = Math.floor((n % 6) / 2);
  return Object.freeze({ leaf, beside: (leafAt(leaf) < Math.PI ? place - 1 : 1 - place) * LEAF.beside });
}));

/** How a leaf is turned on the turntable: it faces the middle, and `leaves` further. */
export const leafYaw = (i, o) => leafAt(i) + Math.PI + o.leaves;

const local = [0, 0, 0];
/** Seat n now: x, y, height, turn, pitch, roll, into `out`. */
export function seatAt(n, o, table, out) {
  const { leaf, beside } = SEATS[n];
  const a = leafAt(leaf);
  const yaw = leafYaw(leaf, o);
  const x = Math.sin(a) * LEAF.ring + Math.cos(yaw) * beside;
  const y = Math.cos(a) * LEAF.ring - Math.sin(yaw) * beside;
  table.at(x, LEAF.seat, y, local);
  const [turn, pitch, roll] = table.turned(yaw);
  out[0] = local[0];
  out[1] = local[1];
  out[2] = local[2];
  out[3] = turn;
  out[4] = pitch;
  out[5] = roll;
  return out;
}

/* ------------------------------------------------------------------ the ways */

/** The top of the leaf that is the bridge, and the step onto the turntable. */
const FOOT = [0, BRIDGE.foot + 0.02, 0];
const TOP = [0, BRIDGE.top, BRIDGE.height + 0.03];
const LOW_ON = FOOT.map((v, k) => v + (TOP[k] - v) * 0.16);
/** Seats this far round from the way in, or nearer, are stepped to from the rim. */
const NEAR = 0.06;
const ON = [0, DISC.radius - 0.08, DISC.floor];

/**
 * From a gate to the seat at [x, y, height]. `length` is in tiles; `at(u, out)` gives x, y, height and turn at the
 * share `u` of the way from the gate. The last step is a little hop up onto the leaf.
 * @param {number[]} gate @param {number[]} seat
 */
export function wayTo(gate, seat) {
  // The corner at the foot of the leaf is rounded off, so that nobody treads on the heels of the one before.
  const corner = [Math.sign(gate[0]) * 0.34, FOOT[1], 0];
  const places = [[gate[0], gate[1], 0], corner, LOW_ON, TOP, ON];
  const to = angleOf(seat[0], seat[1]);
  const around = to > 0.5 ? to - 1 : to;
  // To a place right beside the way in they step straight from the rim; to the others they go round inside the leaves.
  const beside = Math.abs(around) < NEAR;
  if (!beside) places.push([0, AISLE, DISC.floor]);
  const steps = beside ? 0 : Math.max(1, Math.ceil(Math.abs(around) * 24));
  for (let i = 1; i <= steps; i++) {
    const a = ((around * i) / steps) * TAU;
    places.push([Math.sin(a) * AISLE, Math.cos(a) * AISLE, DISC.floor]);
  }
  places.push([seat[0], seat[1], seat[2]]);
  const legs = places.slice(1).map((b, i) => {
    const a = places[i];
    // Up the steep leaf they keep their pace over the ground, so that there is room between them.
    return { a, b, long: Math.hypot(b[0] - a[0], b[1] - a[1], (b[2] - a[2]) * 0.35) };
  });
  const length = legs.reduce((sum, leg) => sum + leg.long, 0);
  return {
    length,
    /** @param {number} u @param {number[]} out */
    at(u, out) {
      let far = Math.max(0, Math.min(1, u)) * length;
      let i = 0;
      while (i < legs.length - 1 && far > legs[i].long) far -= legs[i++].long;
      const { a, b, long } = legs[i];
      const s = long ? Math.min(1, far / long) : 1;
      for (let k = 0; k < 3; k++) out[k] = a[k] + (b[k] - a[k]) * s;
      if (i === legs.length - 1) out[2] += Math.sin(s * Math.PI) * 0.1;
      out[3] = angleOf(b[0] - a[0], b[1] - a[1]);
      return out;
    },
  };
}

/** Ticks that somebody needs for a way. */
export const ticksOf = (way) => way.length / WALK;
