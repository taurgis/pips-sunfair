/**
 * @file Pip beside the child in the front car (docs/rides/pip-in-the-car.md): what he does at every moment follows from
 * the track and from what stands near, so it is the same each time. Pure numbers: angles in radians, 0 to 1 elsewhere.
 */

const RATE = 30;
const TAU = Math.PI * 2;
/** A slope down from which on it is a drop. */
const DROP = (-14 * Math.PI) / 180;
const PAWS_BEFORE = 0.7;
const WAVE = 1.9;
const WAVE_EVERY = 6.4;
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
 *   lids: boolean, tremble: number
 * }} Moment `turn` of the head and `body` to the left, `lean` forward, `roll` into a bend, `paws` up, `wave` of a
 * paw, `ears` back
 */

/** @returns {Moment} */
export const moment = () => ({ turn: 0, body: 0, lean: 0, roll: 0, paws: 0, wave: 0, ears: 0, mouth: 0, lids: false, tremble: 0 });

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

  /** From and to of every drop, in seconds. */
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

  /** When he looks round and waves: at the start, and after a longer drop, with time between. */
  const waves = [];
  if (!calm) {
    // Not before the station's posts are behind him: his arm would meet one.
    for (const at of [Math.max(0.8, seat.open), ...drops.filter(([a, b]) => b - a > 0.5).map(([, b]) => b + 0.5)]) {
      if (at + WAVE < seat.shut && (!waves.length || at - waves[waves.length - 1] > WAVE_EVERY)) waves.push(at);
    }
  }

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
    waves,
    /** @param {number} sec @param {Moment} into */
    at(sec, into) {
      const now = read(sec);
      const before = read(sec - 0.25);
      const i = clamp(sec * RATE, 0, count - 1);
      const low = Math.floor(i);
      const look = turns[low] + (turns[Math.min(count - 1, low + 1)] - turns[low]) * (i - low);
      let paws = 0;
      let ears = 0;
      if (!calm) {
        for (const [a, b] of drops) paws = Math.max(paws, Math.min(ramp((sec - a + PAWS_BEFORE) / 0.45), ramp((b + 0.35 - sec) / 0.35)));
        ears = ramp(-now.slope / 0.7) * 0.9 + 0.08;
      }
      let wave = 0;
      for (const at of waves) {
        if (sec >= at && sec <= at + WAVE && !dropping(sec, PAWS_BEFORE)) {
          wave = Math.min(ramp((sec - at) / 0.35), ramp((at + WAVE - sec) / 0.35));
        }
      }
      // Turning round to the child, who sits on his right: with his arm up he laughs over his shoulder at them.
      const to = Math.max(wave, paws);
      into.turn = look * (1 - to) * 0.62 - Math.max(wave * 0.94, paws * 1.45);
      into.body = look * (1 - to) * 0.38 - Math.max(wave * 0.31, paws * 0.55);
      into.lean = calm ? 0 : ramp(now.slope / 0.6) * 0.28;
      const bend = Math.atan2(Math.sin(now.heading - before.heading), Math.cos(now.heading - before.heading));
      into.roll = calm ? 0 : clamp(bend * 0.9 - now.roll * 0.3, -LEAN_MOST, LEAN_MOST);
      into.paws = paws;
      into.wave = wave;
      into.ears = ears;
      into.tremble = paws > 0.5 ? Math.sin(sec * 37) * 0.06 : 0;
      into.mouth = Math.max(paws * 0.75, wave * 0.6);
      into.lids = false;
      if (!calm) {
        let next = BLINKS[0];
        let n = 0;
        while (next < sec) next += BLINKS[++n % BLINKS.length];
        into.lids = next - sec < BLINK;
      }
      return into;
    },
  };
}
