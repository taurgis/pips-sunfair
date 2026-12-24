/**
 * @file The lap of honour of a train that was just laid (docs/rides/park-train.md): once round its loop, or there and
 * back, on top of its place in the timetable. It shows at once what was made, also while the sun stands still; the day
 * knows nothing of it.
 */
import { LENGTH, pointAt } from '../../core/train/index.js';
import { TICKS_PER_SECOND } from '../../shared/clock.js';

/** Tiles a second, and the seconds that pulling away and braking take. */
const PACE = 3.2;
const RAMP = 1.2;
const SHORT = 5;
const LONG = 16;
/** Seconds between letting go and pulling away. */
export const PAUSE = 0.6;
/** It stops so far before a crossing where somebody stands, and goes only when there is so far to go, in tiles. */
const CLEAR = 1;
const WORTH = 2;
/** Seconds between the moments at which it is asked whether the train is on a crossing. */
const STEP = 0.1;
/** So near to the middle of a crossing somebody stands on it, in tiles. */
const ON = 0.8;

/** Seconds that a lap over `tiles` takes. */
export const secondsFor = (tiles) => Math.max(SHORT, Math.min(LONG, tiles / PACE + RAMP));

/** How much of the way is done after `u` of `whole` seconds, 0 to 1. */
export function share(u, whole) {
  if (u <= 0) return 0;
  if (u >= whole) return 1;
  const top = 1 / (whole - RAMP);
  if (u < RAMP) return (top * u * u) / (2 * RAMP);
  if (u > whole - RAMP) return 1 - (top * (whole - u) * (whole - u)) / (2 * RAMP);
  return top * (u - RAMP / 2);
}

/**
 * Whether somebody stands on a crossing at tick t.
 * @param {import('../../contracts.js').DayPlan} plan @param {number} t
 * @returns {(rails: import('./track.js').Rails, crossing: { from: number, to: number }) => boolean}
 */
export function peopleOn(plan, t) {
  const who = /** @type {import('../../contracts.js').Whereabouts} */ ({});
  const spot = { x: 0, y: 0 };
  return (rails, { from, to }) => {
    for (let n = 0; n < (plan.count ?? 0); n++) {
      if (!plan.where(n, t, who) || who.doing === 'ride' || who.doing === 'train') continue;
      for (let s = from; s <= to + 0.01; s += 0.5) {
        pointAt(rails.line, s, spot);
        if (Math.hypot(who.x - spot.x, who.y - spot.y) < ON) return true;
      }
    }
    return false;
  };
}

/** How far it may go: once round, or how many tiles one way before it comes back (negative: backwards). */
function wayOf(rails, head, busy) {
  const { line, crossings, closed } = rails;
  const held = crossings.filter((crossing) => busy(rails, crossing));
  if (closed) {
    let room = line.length;
    for (const { from } of held) {
      const ahead = (((from - head) % line.length) + line.length) % line.length;
      room = Math.min(room, ahead - CLEAR);
    }
    return { round: held.length === 0, far: room };
  }
  let high = line.length;
  let low = Math.min(head, LENGTH);
  for (const { from, to } of held) {
    if (from >= head) high = Math.min(high, from - CLEAR);
    if (to + LENGTH <= head) low = Math.max(low, to + LENGTH + CLEAR);
  }
  return { round: false, far: high - head > head - low ? high - head : low - head };
}

/** Whether a train with its front at `head` is on this crossing. */
function covers({ line, closed }, head, { from, to }) {
  if (!closed) return head > from && head - LENGTH < to;
  return (((head - from) % line.length) + line.length) % line.length < to - from + LENGTH;
}

/**
 * The lap of a train whose front the timetable has at `head`, or null when there is no room to go anywhere.
 * `offset(u)`: how far ahead of that place it is, `u` seconds after it pulled away. `times`: when it is on each
 * crossing, in ticks since then, as `passes` tells of a day.
 * @param {import('./track.js').Rails} rails @param {number} head
 * @param {ReturnType<typeof peopleOn>} busy
 */
export function lapOf(rails, head, busy) {
  const { round, far } = wayOf(rails, head, busy);
  if (!round && Math.abs(far) < WORTH) return null;
  const seconds = secondsFor(round ? far : 2 * Math.abs(far));
  const half = seconds / 2;
  const offset = round
    ? (u) => far * share(u, seconds)
    : (u) => far * (u < half ? share(u, half) : share(seconds - u, half));
  const times = rails.crossings.map((crossing) => {
    const list = [];
    let on = null;
    for (let u = 0; u <= seconds; u += STEP) {
      const there = covers(rails, head + offset(u), crossing);
      if (there && on === null) on = u;
      if (!there && on !== null) {
        list.push([on * TICKS_PER_SECOND, u * TICKS_PER_SECOND]);
        on = null;
      }
    }
    if (on !== null) list.push([on * TICKS_PER_SECOND, seconds * TICKS_PER_SECOND]);
    return list;
  });
  return { seconds, offset, times };
}
