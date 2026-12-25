/**
 * @file What Pip does on the bench ahead in the park train (docs/rides/park-train.md, "Riding along"): by turns he looks
 * at what comes by and back over his shoulder at the child, who sits behind him, and twice he points. In between he does
 * the little things of the car (acts.js), each once in a ride, and comes up into the wind when the train is at its
 * fastest. Pure numbers: seconds, radians, 0 to 1.
 */
import { CALMS, mixActs } from './acts.js';

/** Samples a second of where his head would like to look. */
const RATE = 10;
/** So long he holds a sight, and so long he looks back at the child after it, seconds. */
const HOLD = 3;
const BACK = 2;
/** So far round he is when he looks at the child, radians: head and body together. */
const BEHIND = 2.2;
/** His neck turns no further than this on his body, and his body no further than this on the bench. */
const NECK = 1.35;
const WAIST = 0.9;
/** So near and so far a sight is worth a look, in tiles, and so far round he can turn to it. */
const REACH = [1.5, 12];
const ROUND = 1.6;
/** Also at what lies ahead he keeps this much of his nose to the side of the park: from the child's seat he is more than a back. */
const NOSE = 0.5;
/** His nose no higher than this and his ears no flatter, seen from behind (acts.js, `wind`, is made for the coaster). */
const NOSE_UP = -0.2;
const FLAT = 0.4;
/** So long he is up in the wind, and not before this second. */
const WIND = 3;
const WIND_FROM = 4.5;
/** So long he points, how often in a ride, and not sooner than this many seconds after the last time. */
const POINT = 2.4;
const POINTS = 2;
const APART = 14;
/** Seconds between two things, at least, so that there is time to look about. */
const GAP = 2.5;
/** After the greeting at the start, in this order; a ride starts somewhere else in it than the next one. */
const ORDER = ['sniff', 'tilt', 'hop', 'shake'];
const BLINK = [3.1, 0.14];

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ramp = (x) => {
  const t = clamp(x, 0, 1);
  return t * t * (3 - 2 * t);
};
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/**
 * @typedef {{ x: number, y: number, rank: number }} Sight
 * @typedef {(sec: number) => { x: number, y: number, heading: number }} Where where his seat is at a second
 */

/** The best thing to see from there, or null. @param {Sight[]} sights @param {ReturnType<Where>} at */
function sightFrom(sights, at) {
  let best = null;
  let least = Infinity;
  for (const sight of sights) {
    const far = Math.hypot(sight.x - at.x, sight.y - at.y);
    if (far < REACH[0] || far > REACH[1] || Math.abs(wrap(Math.atan2(sight.x - at.x, sight.y - at.y) - at.heading)) > ROUND) continue;
    const worth = sight.rank * 100 + far;
    if (worth < least) [best, least] = [sight, worth];
  }
  return best;
}

/** The first second at which the train is near its fastest. @param {number} seconds @param {Where} where */
function fastest(seconds, where) {
  const speeds = [];
  for (let sec = WIND_FROM; sec < seconds - WIND - 1; sec += 0.5) {
    // `where` may give the same object each time: the first place is kept as numbers.
    const { x, y } = where(sec);
    const next = where(sec + 0.5);
    speeds.push({ sec, far: Math.hypot(next.x - x, next.y - y) });
  }
  const most = Math.max(0, ...speeds.map((one) => one.far));
  return speeds.find((one) => most > 0 && one.far >= most * 0.9)?.sec ?? null;
}

/**
 * The times at which he points and comes up into the wind, and what he does in the gaps.
 * @param {number} seconds of the ride @param {(sec: number) => Sight|null} seen @param {Where} where
 */
export function planRide(seconds, seen, where) {
  const wind = fastest(seconds, where);
  const acts = wind === null ? [] : [{ name: 'wind', from: wind, to: wind + WIND }];
  const points = [];
  const shown = new Set();
  for (let sec = 6; sec < seconds - POINT - 3 && points.length < POINTS; sec += 0.5) {
    if (points.length && sec - points[points.length - 1].from < APART) continue;
    if (acts.some((one) => sec < one.to + 1 && sec + POINT > one.from - 1)) continue;
    const sight = seen(sec);
    if (!sight || shown.has(sight)) continue;
    shown.add(sight);
    points.push({ from: sec, to: sec + POINT, sight });
  }
  const first = Math.round(seconds * 10) % ORDER.length;
  const waiting = ['greet', ...ORDER.map((_, n) => ORDER[(first + n) % ORDER.length])];
  const busy = [...acts, ...points].sort((a, b) => a.from - b.from);
  let at = 1.5;
  for (let i = 0; waiting.length && i <= busy.length; i++) {
    const until = i < busy.length ? busy[i].from - GAP / 2 : seconds - 2;
    while (waiting.length && at + CALMS[waiting[0]][0] <= until) {
      const name = waiting.shift();
      acts.push({ name, from: at, to: at + CALMS[name][0] });
      at += CALMS[name][0] + GAP;
    }
    if (i < busy.length) at = Math.max(at, busy[i].to + GAP / 2);
  }
  return { points, acts: acts.sort((a, b) => a.from - b.from) };
}

/**
 * @param {number} seconds of the ride @param {Where} where @param {Sight[]} sights
 * @param {number} side which way the child looks in to the park: 1 left, -1 right @param {boolean} calm
 */
export function createTrainPip(seconds, where, sights, side, calm) {
  const seen = (sec) => sightFrom(sights, where(sec));
  const { points, acts } = calm ? { points: [], acts: [] } : planRide(seconds, seen, where);

  /* Where he would look, worked through once: a sight and the child by turns, and the head turns softly from one to the other. */
  const turns = new Float32Array(Math.ceil(seconds * RATE) + 1);
  const speed = (calm ? 0.9 : 2.4) / RATE;
  let sight = null;
  let until = 0;
  let back = true;
  let turn = 0;
  for (let i = 0; i < turns.length; i++) {
    const sec = i / RATE;
    const pointed = points.find((one) => sec >= one.from - 0.6 && sec <= one.to);
    if (pointed) [sight, until, back] = [pointed.sight, sec, false];
    else if (sec >= until) {
      sight = back ? seen(sec) : null;
      back = !sight;
      until = sec + (back ? BACK : HOLD);
    }
    const at = where(sec);
    let aim = back ? side * BEHIND : 0;
    if (sight) aim = side * clamp(side * wrap(Math.atan2(sight.x - at.x, sight.y - at.y) - at.heading), NOSE, ROUND);
    turn += clamp(aim - turn, -speed, speed);
    turns[i] = turn;
  }

  return {
    points,
    acts,
    /** @param {number} sec @param {import('./pip.js').Moment} into */
    at(sec, into) {
      const look = turns[clamp(Math.round(sec * RATE), 0, turns.length - 1)];
      const { sum, taken, shut } = mixActs(acts, sec);
      const now = points.find((one) => sec > one.from && sec < one.to);
      const point = now ? Math.min(ramp((sec - now.from) / 0.45), ramp((now.to - sec) / 0.35)) : 0;
      /* Two taps on the bar, once his nose is there. */
      const tap = now ? Math.max(0, Math.sin(clamp(sec - now.from - 0.6, 0, 1) * Math.PI * 4)) : 0;
      const free = 1 - taken;
      // To point, a fox turns its nose there, goes up on its front legs and taps the bar: its paws stay where they are.
      into.turn = clamp(look * free * 0.62 + side * sum.child, -NECK, NECK);
      into.body = clamp(look * free * 0.38 + side * (sum.side * 1.2 + sum.child * 0.15), -WAIST, WAIST);
      into.lean = sum.low + 0.12 * point;
      into.roll = 0;
      into.pat = Math.max(sum.pat, tap);
      // From the bench behind him, ears laid flat and a nose high in the air are a head without ears, with an eye on
      // top. In the wind his ears go out to the sides more than back, and the nose only so far up.
      into.out = Math.max(sum.out, 0.8 * sum.back);
      into.nod = Math.max(NOSE_UP, sum.nod) - 0.16 * point;
      into.tilt = sum.tilt;
      into.up = sum.up + 0.03 * point;
      into.ears = calm ? 0 : Math.min(FLAT, 0.08 + sum.back);
      into.mouth = Math.min(1, sum.mouth + point * 0.35);
      into.lids = !calm && (shut || sec % BLINK[0] < BLINK[1]);
      return into;
    },
  };
}
