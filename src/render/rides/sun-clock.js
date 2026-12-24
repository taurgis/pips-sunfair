/**
 * @file How the Sun Clock moves (docs/rides/sun-clock.md). The two cabins go up softly, look in at the balcony, one a
 * little lower and then higher than the other, and come down: only they follow the round. The hand, the pendulum, the
 * bird, the doors and the animal of the hour follow the tick of the day alone, with or without riders.
 */
import { friendPart, livePart, lotOf, movingOf, partList, rideShow, speedOf, turn01 } from './form.js';
import { hourParts, soft01 } from './sun-clock-hours.js';
import {
  BALCONY, BIRD, BOB, CABIN, CABINS, DIAL, DOORS, HIGH, HOUSE, LOW, PENDULUM, PIECE, SEAT_UP, WHEEL, fromHouse, seatPlace,
} from './sun-clock-shape.js';
import { riderOf } from './sun-clock-walk.js';
import spec from '../../shared/catalog/rides/sun-clock.js';

const TAU = Math.PI * 2;
const SECONDS_A_TICK = 0.6;
/** Seconds that the cabins move in one round. */
const SECONDS = (spec.round - 20) * SECONDS_A_TICK;

/** So many pieces of cable hang from each wheel. */
const PIECES = Math.ceil((WHEEL - LOW - CABIN.top) / PIECE);

/** How high the floors of the left and the right cabin are at `k`, into `out`. Calm: no rocking at the window. */
export function floors(k, calm, out = [0, 0]) {
  const u = k > 0 && k < 1 ? k * SECONDS : 0;
  const up = soft01(1.5, 9.5, u) * (1 - soft01(18.5, 25, u));
  const rock = calm ? 0 : soft01(9.5, 10.5, u) * (1 - soft01(17.5, 18.5, u)) * Math.sin((TAU * (u - 9.5)) / 4.5) * BOB;
  out[0] = LOW + (HIGH - LOW) * up + rock;
  out[1] = LOW + (HIGH - LOW) * up - rock;
  return out;
}

/** How far the little gates of the cabins are up, 0 lying open to 1 shut: they shut as it sets off. */
export function shut(k) {
  if (k <= 0 || k >= 1) return 0;
  return soft01(0, 1.5, k * SECONDS) * (1 - soft01(SECONDS - 1.5, SECONDS, k * SECONDS));
}

/** The swing of the pendulum at tick `t`, in turns; half as wide in calm motion. */
export const swing = (t, calm) => (calm ? 0.5 : 1) * PENDULUM.swing * Math.sin((TAU * t * SECONDS_A_TICK) / PENDULUM.seconds);

/** Where the hand points at tick `t`, in turns clockwise from the top: the day is from 8 to 20 o'clock. */
export const handAt = (t) => turn01((8 + t / 100) / 12);

/** How far the little bird is out of its window at tick `t`, 0 to 1: on every hour and half hour. */
export function birdOut(t) {
  const q = ((t % 50) + 50) % 50;
  return soft01(0, 1.2, q) * (1 - soft01(7.8, 9, q));
}

const heights = [0, 0];
const at = [0, 0, 0, 0];

function seat(n, k, round, calm) {
  const { cabin, dx, dy, turn } = seatPlace(n);
  floors(k, calm, heights);
  at[0] = CABINS[cabin][0] + dx;
  at[1] = CABINS[cabin][1] + dy;
  at[2] = heights[cabin] + SEAT_UP;
  at[3] = turn;
  return at;
}

const lot = lotOf(spec);
/** Parts that are used again in every frame, and the list of those that are there. */
const POOL = partList(128);
const LIST = [];
let used = 0;

/** The next part, moved and drawn from its shape. */
export function add(model, shape, x, y, height, turn, pitch = 0, roll = 0) {
  const part = livePart(POOL[used++], model, x, y, height, turn01(turn), turn01(pitch), turn01(roll), shape);
  part.on = undefined;
  part.joins = undefined;
  LIST.push(part);
  return part;
}

/** A part of the house: `across` and `front` of its middle. */
function onHouse(model, shape, across, front, height, turn = 0, pitch = 0, roll = 0) {
  const [x, y] = fromHouse(across, front);
  return add(model, shape, x, y, height, HOUSE + turn, pitch, roll);
}

/** The cabins (parts 0 and 1, where the riders sit), their cables and their gates. */
function cabins(k, calm) {
  floors(k, calm, heights);
  for (let c = 0; c < 2; c++) add('sun-clock-cabin', 'e', CABINS[c][0], CABINS[c][1], heights[c], 0);
  const up = shut(k);
  for (let c = 0; c < 2; c++) {
    const [x, y] = CABINS[c];
    // The left one is left and entered at its sides, the right one at its front and its left.
    const sides = c === 0 ? [0, 0.5] : [0.75, 0.5];
    for (const side of sides) {
      add('sun-clock-flap', 'e', x + Math.sin((side + 0.25) * TAU) * CABIN.floor, y + Math.cos((side + 0.25) * TAU) * CABIN.floor,
        heights[c], side, 0, -0.25 * (1 - up));
    }
    // Pieces hang down from the wheel, never above it; those that are not needed wait inside the cabin's cap.
    const tip = heights[c] + CABIN.top - 0.08;
    for (let i = 0; i < PIECES; i++) add('sun-clock-rope', 'e', x, y, Math.min(Math.max(WHEEL - PIECE * (i + 1), tip), WHEEL - PIECE), 0);
  }
}

/** The bird comes out of its window, bobs as it calls and beats its wings. */
function bird(t, calm) {
  const out = birdOut(t);
  if (out <= 0) return;
  const seconds = (((t % 50) + 50) % 50) * SECONDS_A_TICK;
  const call = calm ? 0 : out * Math.max(0, Math.sin((TAU * seconds) / 0.8)) ** 2;
  const height = BIRD.height - 0.06 + 0.035 * call;
  const front = BIRD.front - 0.24 + 0.46 * out;
  onHouse('sun-clock-bird', 'body', 0, front, height, 0, -0.03 * call);
  const beat = calm ? 0 : out * 0.09 * Math.sin((TAU * seconds) / 0.5);
  onHouse('sun-clock-bird', 'wingL', 0.07, front - 0.01, height + 0.02, 0, 0, beat);
  onHouse('sun-clock-bird', 'wingR', -0.07, front - 0.01, height + 0.02, 0, 0, -beat);
}

/** A door of the balcony on its hinge at side `s`, `open` 0 to 1: it swings out to the front. */
function door(s, open) {
  onHouse('sun-clock-door', s < 0 ? 'left' : 'right', s * (DOORS.across + DOORS.width / 2), DOORS.front,
    BALCONY, s * 0.34 * open);
}

function parts(k, round, calm, t) {
  used = 0;
  LIST.length = 0;
  cabins(k, calm);
  onHouse('sun-clock-hand', 'e', 0, DIAL.front + 0.09, DIAL.height, 0, 0, -handAt(t));
  onHouse('sun-clock-pendulum', 'e', 0, PENDULUM.front, PENDULUM.height, 0, 0, swing(t, calm));
  const [left, right] = hourParts(t, calm, add);
  door(-1, left);
  door(1, right);
  bird(t, calm);
  LIST.push(friendPart(POOL[used++], lot, k, calm));
  return LIST;
}

const shared = rideShow({
  kind: 'sun-clock',
  speed: (k) => speedOf(k, 0.15, 0.15),
  parts,
  seat,
  on: (n) => seatPlace(n).cabin,
  way: { spec, ring: 0, floor: 0 },
});

/** The walk on and off goes through the cabins, so it has its own. */
export default Object.freeze({ ...shared, rider: riderOf(seat, shared, movingOf) });
