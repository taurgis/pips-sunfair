/**
 * @file Pip beside the child in the front car (docs/rides/pip-in-the-car.md): what he does at every moment follows from
 * the track and from what stands near, so it is the same each time. Pure numbers: angles in radians, 0 to 1 elsewhere.
 */
import { mixActs, planActs } from './acts.js';

const RATE = 30;
const TAU = Math.PI * 2;
/** A slope down from which on it is a drop. */
const DROP = (-14 * Math.PI) / 180;
const LOOK_HOLD = 2.6;
const SIGHT_REACH = 15;
const LEAN_MOST = (13 * Math.PI) / 180;
/** Seconds between two blinks, round and round. */
const BLINKS = [2.3, 3.7, 1.6, 2.9, 4.2, 2.0, 3.1];
const BLINK = 0.14;

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const ramp = (x) => {
  const t = clamp(x, 0, 1);
  return t * t * (3 - 2 * t);
};

/**
 * @typedef {{
 *   turn: number, body: number, lean: number, roll: number, paws: number, wave: number, ears: number, mouth: number,
 *   lids: boolean, tremble: number, nod: number, tilt: number, up: number
 * }} Moment `turn` of the head and `body` to the left, `lean` forward, `roll` into a bend, `paws` up, `wave` of a
 * paw, `ears` back, `nod` of the nose down, `tilt` of the head to one side, `up` off the seat in tiles
 */

/** @returns {Moment} */
export const moment = () => ({ turn: 0, body: 0, lean: 0, roll: 0, paws: 0, wave: 0, ears: 0, mouth: 0, lids: false, tremble: 0, nod: 0, tilt: 0, up: 0 });

/**
 * @typedef {{ x: number, y: number, rank: number }} Sight what is worth a look: the lower `rank`, the lovelier
 */

/** The loveliest thing near a place, not right behind. */
function sightFrom(sights, x, y, heading) {
  let best = null;
  let least = Infinity;
  for (const sight of sights) {
    const far = Math.hypot(sight.x - x, sight.y - y);
    if (far > SIGHT_REACH || far < 1.2) continue;
    let side = Math.atan2(sight.x - x, sight.y - y) - heading;
    side = Math.atan2(Math.sin(side), Math.cos(side));
    if (Math.abs(side) > 2.2) continue;
    const worth = sight.rank * 100 + far;
    if (worth < least) {
      least = worth;
      best = sight;
    }
  }
  return best;
}

/**
 * @param {ReturnType<typeof import('./seat.js').createSeat>} seat
 * @param {Sight[]} sights @param {boolean} calm
 */
export function createPipMoves(seat, sights, calm) {
  const count = Math.ceil(seat.seconds * RATE) + 1;
  const car = [0, 0, 0, 0, 0, 0];
  const track = Array.from({ length: count }, (_, i) => {
    const sec = i / RATE;
    seat.car(sec, car);
    return { x: car[0], y: car[1], heading: car[3] * TAU, roll: car[5] * TAU, slope: seat.slope(sec) };
  });

  /** From and to of every drop, in seconds. @type {[number, number][]} */
  const drops = [];
  for (let i = 0; i < count; i++) {
    if (track[i].slope > DROP) continue;
    const from = i / RATE;
    while (i + 1 < count && track[i + 1].slope <= DROP) i++;
    const last = drops[drops.length - 1];
    if (last && from - last[1] < 0.6) last[1] = i / RATE;
    else drops.push([from, i / RATE]);
  }
  const dropping = (sec, early = 0) => drops.some(([a, b]) => sec >= a - early && sec <= b + 0.15);
  const height = (sec) => seat.car(sec, car)[2];
  const acts = calm ? [] : planActs(drops, drops.map(([a, b]) => height(a) - height(b)), seat.open, seat.shut);

  /** Where the head looks, worked through once: a sight is held for a while, and the head turns softly to it. */
  const turns = new Float32Array(count);
  let sight = null;
  let since = -LOOK_HOLD;
  let turn = 0;
  const speed = (calm ? 1.1 : 2.6) / RATE;
  for (let i = 0; i < count; i++) {
    const sec = i / RATE;
    const at = track[i];
    if (sec - since >= LOOK_HOLD) {
      sight = sightFrom(sights, at.x, at.y, at.heading);
      since = sec;
    }
    let aim = 0;
    // In the station he looks ahead: turned, his nose would meet a post.
    if (sight && sec > seat.open + 0.3 && sec < seat.shut - 0.8 && !dropping(sec, 0.3)) {
      const side = Math.atan2(sight.x - at.x, sight.y - at.y) - at.heading;
      aim = clamp(Math.atan2(Math.sin(side), Math.cos(side)), -1.5, 1.5);
    }
    turn += clamp(aim - turn, -speed, speed);
    turns[i] = turn;
  }

  const read = (sec) => track[clamp(Math.round(sec * RATE), 0, count - 1)];

  return {
    drops,
    acts,
    /** @param {number} sec @param {Moment} into */
    at(sec, into) {
      const now = read(sec);
      const before = read(sec - 0.25);
      const i = clamp(sec * RATE, 0, count - 1);
      const low = Math.floor(i);
      const look = turns[low] + (turns[Math.min(count - 1, low + 1)] - turns[low]) * (i - low);
      const { sum, taken, shut } = mixActs(acts, sec);
      into.turn = look * (1 - taken) * 0.62 - sum.child;
      into.body = look * (1 - taken) * 0.38 - sum.side;
      into.lean = calm ? 0 : ramp(now.slope / 0.6) * 0.28 + sum.low;
      const bend = Math.atan2(Math.sin(now.heading - before.heading), Math.cos(now.heading - before.heading));
      into.roll = calm ? 0 : clamp(bend * 0.9 - now.roll * 0.3, -LEAN_MOST, LEAN_MOST);
      into.paws = sum.paw;
      into.wave = sum.hello;
      into.nod = sum.nod;
      into.tilt = sum.tilt;
      into.up = sum.up;
      into.ears = calm ? 0 : Math.min(1, ramp(-now.slope / 0.7) * 0.9 + 0.08 + sum.back);
      into.tremble = sum.paw > 0.5 ? Math.sin(sec * 37) * 0.06 : 0;
      into.mouth = Math.min(1, sum.mouth);
      into.lids = false;
      if (!calm) {
        let next = BLINKS[0];
        let n = 0;
        while (next < sec) next += BLINKS[++n % BLINKS.length];
        into.lids = shut || next - sec < BLINK;
      }
      return into;
    },
  };
}
