/**
 * @file How the train goes round: its speed and time at every place, how far the track leans into its bends,
 * and where each car is. All cars move at one speed, that of the middle of the train.
 */
import { atan, clamp, cos, length, radians, sin } from './maths.js';
import {
  BANK_MAX, BANK_PART, BRAKE, DRAG, FAST, GRAVITY, HEAD, HOME, LIFT_SPEED, MIDDLE, ROLL_GRAVITY,
  ROLL_MAX, STATION, TICK, WAIT,
} from './rules.js';
import { sortOf } from './sorts.js';

const START = HEAD - MIDDLE; // where the middle of the train stands
const WALKING = 1; // how fast the train rolls into the station

/** The curvature of the track in the flat at each sample; positive turns towards (-y, x). */
export function curvature(x, y, reach = 3) {
  const n = x.length;
  const out = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const a = (i - reach + n) % n;
    const b = (i + reach) % n;
    const ux = x[i] - x[a];
    const uy = y[i] - y[a];
    const vx = x[b] - x[i];
    const vy = y[b] - y[i];
    const all = length(ux, uy) * length(vx, vy) * length(x[b] - x[a], y[b] - y[a]);
    out[i] = all > 0 ? 2 * (ux * vy - uy * vx) / all : 0;
  }
  return out;
}

/** A splash takes this much of the speed of a ferry, and it gets going again in this many tiles. */
const BRAKED = 0.33;
const AGAIN = 3;

/** How much of its speed a ferry keeps with its middle at `m`: a splash holds it back, softly. */
function splashedAt(track, m) {
  let kept = 1;
  for (const { from, to, kind } of track.pieces ?? []) {
    if (kind !== 'splash' || !track.sort) continue;
    const [a, b] = [from * track.step, to * track.step];
    const part = Math.min(clamp((m - a + 1) / 1, 0, 1), clamp((b + AGAIN - m) / AGAIN, 0, 1));
    kept = Math.min(kept, 1 - BRAKED * part);
  }
  return kept;
}

/** Speed (tiles a second) when the middle of the train is at each sample, and whether it ever nearly stops. */
export function speeds(track) {
  const { n, step, h, lift, shed = 0 } = track;
  const { dark } = sortOf(track);
  const long = n * step;
  const speed = new Float64Array(n);
  const end = START + long;
  let stalls = false;
  for (let k = 0; k < n; k++) {
    let m = k * step;
    if (m < START) m += long;
    let v = LIFT_SPEED;
    if (m > lift.to) {
      const free = LIFT_SPEED * LIFT_SPEED + 2 * ROLL_GRAVITY * (track.top - h[k]) - DRAG * (m - lift.to);
      if (free < 0.64 && m < long - 2) stalls = true;
      v = Math.min(FAST, Math.sqrt(Math.max(0.64, free))) * splashedAt(track, m);
    }
    // under the hill it goes slowly, so that there is time to see
    if (shed && m < STATION + shed) v = Math.min(v, dark);
    // getting going at walking pace, the brakes, and rolling softly to a stop
    v = Math.min(v, Math.sqrt(0.06 + 0.9 * (m - START)), Math.sqrt(WALKING + 2.8 * Math.max(0, long + 1 - m)), Math.sqrt(0.06 + (end - m)));
    speed[k] = v;
  }
  return { speed, stalls };
}

/** Seconds from leaving until the middle of the train is `START + k * step` along. One more entry than samples. */
export function timetable(speed, step) {
  const n = speed.length;
  const first = START / step;
  const at = (k) => {
    const s = (first + k) % n;
    const i = Math.floor(s);
    return speed[i] + (speed[(i + 1) % n] - speed[i]) * (s - i);
  };
  const time = new Float64Array(n + 1);
  for (let k = 0; k < n; k++) time[k + 1] = time[k] + step / ((at(k) + at(k + 1)) / 2);
  return time;
}

/** Ticks from getting on to getting off. */
export const roundOf = (seconds) => Math.floor(seconds / TICK) + 1 + WAIT + HOME;

/**
 * The lean into each bend as its tangent: what the speed asks for, four fifths of it, never more than 40 degrees,
 * and rolled in and out slowly. Positive: the rail on the outside of a bend towards (-y, x) is the higher one.
 * `held`: where else than in the station and the brakes the track has to be level, as at the start of a looping.
 */
export function banks(track, held = (_s) => false) {
  const { n, step, speed } = track;
  const begin = STATION + (track.shed ?? 0);
  const bend = curvature(track.x, track.y);
  const long = n * step;
  let angle = Float64Array.from(bend, (k, i) => {
    const s = i * step;
    if (s < begin || s > long - BRAKE || held(s)) return 0;
    return atan(clamp(BANK_PART * speed[i] * speed[i] * k / GRAVITY, -BANK_MAX, BANK_MAX));
  });
  for (let r = 0; r < 2; r++) {
    angle = angle.map((_, i) => {
      let sum = 0;
      for (let d = -4; d <= 4; d++) sum += angle[(i + d + n) % n];
      return sum / 9;
    });
  }
  const level = (i) => i * step < begin || i * step > long - BRAKE || held(i * step);
  const most = radians(ROLL_MAX - 1.5) * step;
  for (let i = 0; i < n; i++) if (level(i)) angle[i] = 0;
  for (let r = 0; r < 2; r++) {
    for (let i = 1; i <= n; i++) angle[i % n] = clamp(angle[i % n], angle[i - 1] - most, angle[i - 1] + most);
    for (let i = n - 1; i >= 0; i--) angle[i] = clamp(angle[i], angle[(i + 1) % n] - most, angle[(i + 1) % n] + most);
  }
  return angle.map((a) => sin(a) / cos(a));
}

/** Where the middle of the train is, `seconds` after leaving, as a distance along the track. */
function middleAt(track, seconds) {
  const { time, step } = track;
  let a = 0;
  let b = time.length - 1;
  while (b - a > 1) {
    const q = (a + b) >> 1;
    if (time[q] <= seconds) a = q;
    else b = q;
  }
  return START + (a + clamp((seconds - time[a]) / (time[b] - time[a] || 1), 0, 1)) * step;
}

/** A place on the track, `s` tiles from the start of the station. */
export function pointAt(track, s) {
  const { n, step, x, y, h, bank } = track;
  const at = s / step - n * Math.floor(s / step / n);
  const i = Math.floor(at) % n;
  const j = (i + 1) % n;
  const f = at - Math.floor(at);
  const dx = x[j] - x[i];
  const dy = y[j] - y[i];
  const flat = length(dx, dy) || 1;
  return {
    s, x: x[i] + dx * f, y: y[i] + dy * f, h: h[i] + (h[j] - h[i]) * f, dx: dx / flat, dy: dy / flat,
    rise: (h[j] - h[i]) / flat, bank: bank[i] + (bank[j] - bank[i]) * f,
  };
}

/**
 * The cars, first one first, at a moment of a round: `k` from 0 (getting on) to 1 (getting off), below 0 while
 * the ride stands still. `rise`: how much the car climbs for a tile; `bank`: how much it leans.
 */
export function trainAt(track, k) {
  const front = frontAt(track, k);
  const { cars, gap } = sortOf(track);
  return Array.from({ length: cars }, (_, i) => pointAt(track, front - i * gap));
}

/** How far along the track the first car is at `k` of a round (as in `trainAt`). */
export function frontAt(track, k) {
  const moving = (track.data.round - WAIT - HOME) * TICK;
  const gone = k < 0 ? 0 : clamp((k * track.data.round - WAIT) * TICK, 0, moving);
  return frontAfter(track, gone / moving);
}

/** How far along the track the first car is after the share `u`, 0 to 1, of the time that the train is under way. */
export function frontAfter(track, u) {
  const { cars, gap } = sortOf(track);
  return middleAt(track, clamp(u, 0, 1) * track.seconds) + (cars - 1) * gap / 2;
}
