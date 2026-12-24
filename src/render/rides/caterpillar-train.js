/**
 * @file How the caterpillar train moves (docs/rides/caterpillar-train.md): a head, a neck with the motor and four
 * wagons of two seats go round the oval of caterpillar-track.js, counterclockwise seen from above. A small wave runs
 * from the tail to the head, as the steps of a real caterpillar do: each ring lifts a little, one after the other.
 *
 * It stops where it started, with the train along the front, which is the station. In calm motion it goes one lap
 * instead of two in the same time, and there is no wave.
 */
import { LENGTH, pitchOf, trackAt } from './caterpillar-track.js';
import { HEAD, HINGE, NECK, SEAT, WAGONS } from './caterpillar-shape.js';
import { friendPart, livePart, lotOf, partList, rideShow, soft, speedOf } from './form.js';
import { boarding } from './caterpillar-boarding.js';
import spec from '../../shared/catalog/rides/caterpillar-train.js';

export { HALF_WAGON, HEAD, NECK, SEAT, WAGONS } from './caterpillar-shape.js';

const TAU = Math.PI * 2;
const SECONDS_A_TICK = 0.6;

/** Of the time that it moves: this much to pull away, this much to stop. */
const UP = 1 / 6;
const DOWN = 1 / 5;
/** Laps in a round, and in calm motion. A lap takes about 10 s, 1.3 m a second, as the small real ones do. */
export const LAPS = 2;
export const CALM_LAPS = 1;
/** The wave: how high a ring lifts, how often a wave starts, and the length of train that one wave covers. */
const WAVE = 0.05;
const WAVE_SECONDS = 2;
const WAVE_LENGTH = 4.8;

/** How far the train has come at `k`, in tiles. */
export const travelled = (k, calm) => (calm ? CALM_LAPS : LAPS) * LENGTH * soft(k, UP, DOWN);

/** How high a ring lifts at tick `t`; `x`: how far it is from the end of the tail. Only while it moves. */
export function wave(x, k, t, calm) {
  if (calm || k <= 0 || k >= 1) return 0;
  const u = (((t * SECONDS_A_TICK) / WAVE_SECONDS - x / WAVE_LENGTH) % 1 + 1) % 1;
  if (u >= 0.5) return 0;
  const s = Math.sin(TAU * u);
  return WAVE * s * s * speedOf(k, UP, DOWN);
}

const front = [0, 0, 0, 0];
const rear = [0, 0, 0, 0];

/**
 * A ring of the train after `travel` tiles, into `out`: x, y of its middle, heading, height of the track under it,
 * and the two axles' x, y, heading and height. Its middle lies between its axles, which are on the rails.
 */
export function ring({ at, half }, travel, out = []) {
  trackAt(at + travel + half, 0, front);
  trackAt(at + travel - half, 0, rear);
  out[0] = (front[0] + rear[0]) / 2;
  out[1] = (front[1] + rear[1]) / 2;
  out[2] = (((Math.atan2(front[0] - rear[0], front[1] - rear[1]) / TAU) % 1) + 1) % 1;
  out[3] = (front[3] + rear[3]) / 2;
  for (let i = 0; i < 4; i++) {
    out[4 + i] = front[i];
    out[8 + i] = rear[i];
  }
  return out;
}

/** Seat `n`: its wagon from the tail, and +1 at the outer side or -1 at the inner. The outer one leaves first. */
const seatOf = (n) => ({ wagon: n >> 1, side: n % 2 ? -1 : 1 });

/** A place beside and behind the middle of a ring at `pose`, into `out`: x, y. `aside`: outward is positive. */
function beside(pose, aside, back, out) {
  const fx = Math.sin(pose[2] * TAU);
  const fy = Math.cos(pose[2] * TAU);
  out[0] = pose[0] - fy * aside - fx * back;
  out[1] = pose[1] + fx * aside - fy * back;
  return out;
}

const pose = [];
const there = [0, 0];
const at = [0, 0, 0, 0, 0, 0];
/** How far a ring tips its nose down: its axles are on the rails. */
const pitchOfRing = (p, half) => pitchOf(p[11], p[7], 2 * half);

/** A point of a tipped ring, `along` to the front of its middle and `up` above the track: how far along and up it is. */
function tipped(pitch, along, up) {
  const cos = Math.cos(pitch * TAU);
  const sin = Math.sin(pitch * TAU);
  return [along * cos + up * sin, up * cos - along * sin];
}

function seat(n, k, round, calm, t) {
  const { wagon, side } = seatOf(n);
  const car = WAGONS[wagon];
  ring(car, travelled(k, calm), pose);
  const pitch = pitchOfRing(pose, car.half);
  const [along, above] = tipped(pitch, -SEAT.back, SEAT.height);
  beside(pose, side * SEAT.aside, -along, there);
  at[0] = there[0];
  at[1] = there[1];
  at[2] = above + pose[3] + wave(car.at, k, t, calm);
  at[3] = pose[2];
  at[4] = pitch;
  return at;
}

/** The lap bar is up while the train stands, and swings down over the riders as it pulls away: 0 down, 1 up. */
export function barUp(k) {
  const s = Math.max(0, Math.min(1, Math.min(k, 1 - k) / 0.04));
  return 1 - s * s * (3 - 2 * s);
}
/** How far the bar swings, 0 to 1 round. */
const BAR_SWING = 0.22;

/** Where in the parts the wagon of seat `n` is: head and neck with their bogies first, then car, bar, bogie, from the front. */
const onPart = (n) => 4 + 3 * (WAGONS.length - 1 - seatOf(n).wagon);

const lot = lotOf(spec);
/** How many parts: head, neck, four wagons with a bar each, a bogie under each of the six rings and the friend. */
const LIST = partList(1 + 1 + 4 + 4 + 6 + 1);
const poses = Array.from({ length: 6 }, () => []);
const under = [];
/** The rings of the train from the head to the tail. */
const TRAIN = [HEAD, NECK, WAGONS[3], WAGONS[2], WAGONS[1], WAGONS[0]];
/** The bogie of each, all alike. */
const BOGIES = TRAIN.map((part) => ({ at: part.at, half: NECK.half }));
const CARS = ['caterpillar-head', 'caterpillar-neck', 'caterpillar-car-pale', 'caterpillar-car', 'caterpillar-car-pale', 'caterpillar-car'];

/** Standing in the station, the head turns to whoever comes in, and it looks ahead again as it sets off. */
const LOOK = 0.14;
const LOOK_FOR = 0.08;

/** The way the head looks at `k`, when the track under it runs at `heading`. */
function headTurn(heading, k) {
  const s = Math.max(0, Math.min(1, 1 - Math.min(k, 1 - k) / LOOK_FOR));
  const off = (((LOOK - heading + 0.5) % 1) + 1) % 1 - 0.5;
  return (((heading + off * s * s * (3 - 2 * s)) % 1) + 1) % 1;
}

/** A head that stands still breathes: it rises and sinks a little, once in four seconds. */
const breath = (k, t, calm) => (calm || (k > 0 && k < 1) ? 0 : 0.01 * (1 - Math.cos(TAU * ((t * SECONDS_A_TICK) / 4))));

function parts(k, round, calm, t) {
  const travel = travelled(k, calm);
  let n = 0;
  for (let i = 0; i < TRAIN.length; i++) {
    const p = ring(TRAIN[i], travel, poses[i]);
    const height = p[3] + wave(TRAIN[i].at, k, t, calm) + (i ? 0 : breath(k, t, calm));
    const turn = i ? p[2] : headTurn(p[2], k);
    const pitch = pitchOfRing(p, TRAIN[i].half);
    const car = n;
    livePart(LIST[n++], CARS[i], p[0], p[1], height, turn, pitch);
    if (i >= 2) {
      const [along, up] = tipped(pitch, HINGE.along, HINGE.height);
      beside(p, 0, -along, there);
      livePart(LIST[n], 'caterpillar-bar', there[0], there[1], height + up, turn, (pitch + barUp(k) * BAR_SWING) % 1);
      LIST[n++].on = car;
    }
    // the wheels stay on the rails: they do not ride the wave
    const axles = ring(BOGIES[i], travel, under);
    livePart(LIST[n++], 'caterpillar-bogie', axles[0], axles[1], axles[3], axles[2], pitchOfRing(axles, NECK.half));
  }
  friendPart(LIST[n], lot, k, calm);
  return LIST;
}

const shared = rideShow({
  kind: 'caterpillar-train',
  speed: (k) => speedOf(k, UP, DOWN),
  parts,
  seat,
  on: onPart,
  way: { spec, ring: 0, floor: 0 },
});

/** The walk on and off goes along the station, not round the ride, so it has its own. */
export default Object.freeze({ ...shared, rider: boarding(seat, shared) });
