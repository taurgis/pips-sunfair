/**
 * @file The giraffe slide as the park and the ride along show it (docs/rides/giraffe-slide.md). The giraffe stands
 * still and turns its head slowly after a visitor, blinks and flicks an ear. Its visitors go one after the other
 * (giraffe-slide-rider.js), each on a leaf.
 */
import { friendPart, livePart, lotOf, partList, turn01 } from './form.js';
import { BETWEEN, LIFT, onSlide, riderAt, slideSpeed, slideTime, slidesAt } from './giraffe-slide-rider.js';
import { NECK_TOP } from './giraffe-slide-way.js';
import spec from '../../shared/catalog/rides/giraffe-slide.js';

/** @typedef {import('../../contracts.js').RideShow} RideShow */

/* ------------------------------------------------------------------ the head */

const smooth = (s) => s * s * (3 - 2 * s);

/** Ticks after the first one let go, and how far the head is turned to the yard then, in degrees. */
const WATCH_ONE = [[0, 0], [1.4, -42], [2.4, -34], [5.8, 48], [6.6, 48]];
const WATCH_TWO = [[10, -40], [11, -34], [14.4, 48], [15.2, 48]];

/** Where the keys have her look `s` ticks after the first one let go, in degrees. */
function keyed(keys, s) {
  let [at, from] = [0, 0];
  for (const [when, yaw] of keys) {
    if (s <= when) return from + (yaw - from) * smooth(Math.max(0, (s - at) / (when - at || 1)));
    [at, from] = [when, yaw];
  }
  return from;
}

/**
 * How far the head is turned to the yard `s` ticks after the ride began to move: after the visitors, and never quite
 * still. It comes to rest before the ride stops, and the round of so many riders is long enough for that.
 */
function yawAt(s, riders, calm) {
  const span = spanOf(riders);
  const rest = smooth(Math.max(0, Math.min(1, (span - s) / 2)));
  const sway = smooth(Math.min(1, s / 1.5)) * (2.2 * Math.sin((s * 2 * Math.PI) / 7.3) + 0.8 * Math.sin((s * 2 * Math.PI) / 3.1));
  const after = keyed(riders > 3 ? [...WATCH_ONE, ...WATCH_TWO] : WATCH_ONE, Math.max(0, s - LEAD));
  return rest * (after + sway) * (calm ? 0.35 : 1);
}

/** The shape of the head at tick `t`: as it is, a blink now and then, an ear against a fly. */
function headShape(yaw, t, calm) {
  if (((t % 9) + 9) % 9 < 0.3) return 'shut';
  const flick = ((t % 23) + 23) % 23;
  if (!calm && Math.abs(yaw) < 4 && (flick < 0.3 || (flick > 0.6 && flick < 0.9))) return t % 46 < 23 ? 'left' : 'right';
  return 'e';
}

/* ------------------------------------------------------------------ the round */

/**
 * The ride counts as moving from just before the first one sits down (ticks after the round began) until the sixth
 * is down: `LEAD` ticks before the first one lets go, and that long after.
 */
const LEAD = 1;
const START = slidesAt(0) - LEAD;
/** How long there is something to watch when so many ride, in ticks since the ride began to move. */
const spanOf = (riders) => LEAD + (riders - 1) * BETWEEN + slideTime(false) + 1.6;
const FULL = spanOf(spec.seats);

const lot = lotOf(spec);
const made = partList(2 + spec.seats);
/** The list that is given out; its length follows who is on the slide. */
const shown = [];
const at = [0, 0, 0, 0, 0, 0, 0];

function parts(k, round, calm, t, riders) {
  const s = k <= 0 ? -1 : k * FULL;
  // Without a count of riders she watches the first one only, which fits the shortest round.
  const yaw = s < 0 ? 0 : yawAt(s, riders || 1, calm);
  // The head turns round the top of the neck and looks to +x, more or less to the yard.
  const head = turn01(0.25 - yaw / 360);
  livePart(made[0], 'giraffe-slide-head', NECK_TOP[0], NECK_TOP[2], NECK_TOP[1], head, 0, 0, headShape(yaw, t, calm));
  friendPart(made[1], lot, k, calm);
  shown.length = 0;
  shown.push(made[0], made[1]);
  // A leaf under everybody who sits on the slide. Without a count of riders there is none.
  const sliding = s < 0 ? 0 : (riders ?? 0);
  for (let n = 0; n < sliding; n++) {
    const gone = s + START - slidesAt(n);
    if (gone < -0.8 || gone >= slideTime(calm)) continue;
    onSlide(gone, calm, at);
    shown.push(livePart(made[2 + n], 'giraffe-slide-mat', at[0], at[1], at[2] - (2 * LIFT) / 3, at[3], at[5], at[6]));
  }
  return shown;
}

/** How fast it goes on the slide at `k`, for the whistle. */
function speed(k) {
  if (k < 0 || k >= 1) return 0;
  let most = 0;
  for (let n = 0; n < spec.seats; n++) most = Math.max(most, slideSpeed(k * FULL + START - slidesAt(n), false));
  return most;
}

/** @type {RideShow} */
export const giraffeSlide = {
  kind: spec.kind,
  still: 'bare',
  sits: 'slide',
  frame: () => 'bare',
  loud: (k) => speed(k),
  time: (round, t) => Math.max(0, Math.min(1, (t - round.from - START) / FULL)),
  parts,
  extras(k, put, ride, t) {
    for (const part of parts(k, ride.round, ride.calm, t, ride.riders)) {
      if (part.live) continue; // drawn from its shape, by `Painter.live`
      put(ride.id(part.model, part.frame), ride.x + part.x, part.height, ride.y + part.y, 0, ride.how, ride.paint);
    }
  },
  carry(seat, k, t, round = 0, calm = false) {
    riderAt(seat, START + Math.max(0, k) * FULL, Infinity, calm, at);
    at[4] = 0;
    return at;
  },
  rider(seat, round, t, nth = 0, calm = false) {
    return riderAt(seat, t - round.from, round.to - round.from, calm, at);
  },
};
