/**
 * @file What the Moonflower does at every moment of a round (docs/rides/moonflower.md): pure numbers from the second in
 * the round, so that the sun can go back through it. In the evening she closes above everybody, opens petal by petal,
 * lifts her heart and leans while the lean travels round, and the hawkmoth comes. By day she is half open and takes
 * one calm turn.
 */
import { PETALS, inFront, outer } from './moonflower-petals.js';
import { soft } from './form.js';

const TAU = Math.PI * 2;
/** How long the show is, in the seconds of the sheet. */
export const SHOW = 49;
/**
 * A round that begins from this tick on is one of the evening: its show plays while it gets dark. A round takes some
 * 140 ticks and the day ends at 1200, so a later limit would let hardly anybody see the whole of it.
 */
export const EVENING = 960;
/** How open she rests: by day half, in the evening wide. */
const REST = Object.freeze({ day: 0.42, eve: 0.8 });

const S = (a, b, x) => {
  const u = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
const mix = (a, b, f) => a + (b - a) * f;

/** By day the petals toward the child lie further open than the rest, so that those who ride are seen over them. */
const FRONT = 0.26;
const FRONTS = Object.freeze([...Array(PETALS).keys()].map((i) => FRONT * inFront(i)));

/** How open she is when nothing happens at tick `t`: she opens wider as it gets dark. */
const restAt = (t) => mix(REST.day, REST.eve, S(1000, 1060, t));

/**
 * When each petal sets off, in seconds after the first. The outer ones go round one by one, and an inner one follows
 * the later of the two beside it, so that it never has to get past them. Closing goes the other way about.
 */
const after = (first) => {
  const delay = Array(PETALS).fill(0);
  const led = [...Array(PETALS).keys()].filter((i) => (first ? outer(i) : !outer(i)));
  led.forEach((i, n) => { delay[i] = n * 0.5; });
  for (let i = 0; i < PETALS; i++) {
    if (!led.includes(i)) delay[i] = Math.max(delay[(i + PETALS - 1) % PETALS], delay[(i + 1) % PETALS]) + 0.3;
  }
  return Object.freeze(delay);
};
const OPENING = after(true);
const CLOSING = after(false);
const LAST = Math.max(...OPENING);
/** How long one petal takes to open and to close in the show. */
const OPENS = 4.7;
const CLOSES = 3.2;

/**
 * @typedef {{
 *   open: number[], twist: number, door: number, rise: number, tilt: number, lean: number, spin: number,
 *   leaves: number, bridge: number, bars: number, flies: number, veins: number, moth: ReturnType<typeof moth>, asleep: boolean, u: number,
 * }} Flower `open`: each petal; `veins`: the second of the show up to which light has climbed them, or -1; `twist`: how open
 * as a whole, which turns the bud; `door`: how open the two beside the bridge; `spin`: of the turntable; `leaves`: how far
 * each leaf has turned beside facing the middle; `bridge`: 0 down, 1 folded up; `bars`: 0 away, 1 in front of those who
 * sit; angles in radians
 */

const state = {
  open: Array(PETALS).fill(0), twist: 0, door: 0, rise: 0, tilt: 0, lean: 0, spin: 0, leaves: 0, bridge: 0, bars: 0,
  flies: 0, veins: -1, moth: null, asleep: false, u: -1,
};

/**
 * The flower at `u` seconds into a round, or between rounds with `u` below 0. The same object every time.
 * @param {number} u @param {number} t the tick now @param {boolean} eve @param {boolean} calm
 * @returns {Flower}
 */
export function flowerAt(u, t, eve, calm) {
  const o = /** @type {Flower} */ (state);
  const rest = eve ? mix(restAt(t), REST.eve, S(0, 3, u)) : restAt(t);
  Object.assign(o, { rise: 0, tilt: 0, lean: 0, spin: 0, leaves: 0, bridge: 0, bars: 0, flies: 0, veins: -1, moth: null, u });
  o.asleep = !eve;
  restOpen(o, rest);
  o.twist = rest;
  if (u < 0) return o;
  o.bars = S(0.2, 1.4, u) * (1 - S(47.4, 48.6, u));
  if (eve) evening(o, u, rest, calm);
  else day(o, u, rest, calm);
  return o;
}

/** Each petal as it rests, `more` further: by day those in front lie lower, in the dark they are all as wide. */
function restOpen(o, rest, more = 0) {
  const day = 1 - (rest - REST.day) / (REST.eve - REST.day);
  for (let i = 0; i < PETALS; i++) o.open[i] = rest + more + FRONTS[i] * day;
  o.door = Math.min(o.open[0], o.open[PETALS - 1]);
}

/**
 * When the light has reached piece `p` of petal `i`: from the heart to the top while the bud is shut, not all petals at
 * quite the same moment, and it goes out from the top down as she comes to rest.
 */
export const veinLit = (i, p, u) => u >= 5.5 + p + 0.11 * ((i * 7) % PETALS) && u < 47.5 - (p + 0.11 * ((i * 3) % PETALS)) * 0.6;

/** @param {Flower} o */
function evening(o, u, rest, calm) {
  restOpen(o, rest);
  for (let i = 0; i < PETALS; i++) {
    const own = o.open[i];
    const shut = own * (1 - S(3 + CLOSING[i], 3 + CLOSES + CLOSING[i], u));
    const again = S(11.5 + OPENING[i], 11.5 + OPENS + OPENING[i], u);
    o.open[i] = u < 11 ? shut : mix(again, own, S(43, 48, u));
  }
  o.veins = u;
  o.twist = u < 11 ? rest * (1 - S(3, 3 + CLOSES + LAST, u)) : mix(S(11.5, 11.5 + OPENS + LAST, u), rest, S(43, 48, u));
  o.door = Math.min(o.open[0], o.open[PETALS - 1]);
  // The leaf swings up against the bud when the petals are shut, so that none of them has to get past it, and comes
  // down again as the two beside it open.
  o.bridge = u < 11 ? S(8.8, 10.8, u) : 1 - S(0.05, 0.45, o.door);
  o.rise = 0.95 * S(16, 23, u) * (1 - S(41, 46.5, u)) - 0.25 * S(31, 33.5, u) * (1 - S(39, 41.5, u));
  o.spin = soft((u - 1) / 46, 0.09, 0.09) * TAU * (calm ? 0.5 : 2.5);
  o.tilt = calm ? 0 : 0.1 * S(20, 24, u) * (1 - S(39, 43, u));
  o.lean = (-u * TAU) / 11;
  // They turn out to see the petals open, and back to the middle before the guest comes. Slowly: the disc turns too.
  o.leaves = Math.PI * (S(16, 22, u) + S(25, 31, u));
  o.flies = S(6, 12, u) * (1 - S(43, 48, u));
  o.moth = moth(u, calm);
}

/** @param {Flower} o */
function day(o, u, rest, calm) {
  const show = S(2, 8, u) * (1 - S(41, 47, u));
  restOpen(o, rest, (0.1 + 0.02 * Math.sin(u * 0.8)) * show);
  o.twist = rest + (0.1 + 0.02 * Math.sin(u * 0.8)) * show;
  o.rise = 0.12 * S(3, 8, u) * (1 - S(41, 46, u));
  o.spin = soft((u - 1) / 46, 0.09, 0.09) * TAU * (calm ? 0.5 : 1.5);
  o.tilt = calm ? 0 : 0.025 * S(8, 12, u) * (1 - S(39, 43, u));
  o.lean = (-u * TAU) / 14;
  o.leaves = TAU * S(6, 40, u);
}

/** When the hawkmoth comes, drinks and goes, in seconds of the show. */
const MOTH = Object.freeze({ from: 25, there: 33.5, leaves: 40, gone: 48.5 });
const seen = { x: 0, y: 0, height: 0, way: 0, pitch: 0, wing: 0, tongue: 0 };

function place(u) {
  const a = S(MOTH.from, MOTH.there, u);
  const b = S(MOTH.leaves, MOTH.gone, u);
  const far = 1 - a + b;
  // It hovers at the left as one looks at the park, so that it is seen from the side, with its tongue in the heart.
  const round = 5.5 + (1 - a) * 3.4 - b * 3.2;
  // She never leaves her own lot sideways: she comes from high up, above any neighbour.
  const r = 1 + Math.min(1, far) * 2.5;
  return [Math.sin(round) * r, Math.cos(round) * r, 3.04 + Math.min(1, far) ** 1.6 * 8 + 0.05 * Math.sin(u * 2.6)];
}

/**
 * The hawkmoth: down out of the dark in a wide spiral, hovering before the heart of the flower with her body still and
 * her tongue in it, and away again. Her wings beat far faster than the eye sees: they tremble, over a pale sweep.
 */
function moth(u, calm) {
  if (u < MOTH.from || u > MOTH.gone) return null;
  const [x, y, height] = place(u);
  const [nx, ny] = place(u + 0.15);
  const go = Math.hypot(nx - x, ny - y);
  let way = Math.atan2(nx - x, ny - y);
  const home = Math.atan2(-x, -y);
  if (go < 0.2) {
    const d = ((((home - way + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
    way += d * (1 - go / 0.2);
  }
  const hover = S(30, MOTH.there, u) * (1 - S(MOTH.leaves, 43, u));
  seen.x = x;
  seen.y = y;
  seen.height = height;
  seen.way = way;
  // Nose up as she hovers, level as she flies.
  seen.pitch = -0.1 * hover - 0.1;
  // Raised (a wing rolls down with a number above 0): flat, they would be a line from the side.
  seen.wing = -0.55 + (calm ? 0.05 * Math.sin(u * TAU) : 0.08 * Math.sin(u * TAU * 5.3));
  // It unrolls as she comes to the flower and rolls up as she leaves.
  seen.tongue = S(MOTH.there - 0.6, MOTH.there + 1.2, u) * (1 - S(MOTH.leaves - 1.5, MOTH.leaves + 0.3, u));
  return seen;
}
