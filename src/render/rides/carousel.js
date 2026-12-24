/**
 * @file The carousel (docs/rides/carousel.md): six horses on poles and a chariot for two on a round floor, under a
 * roof on seven arms. It turns counterclockwise, two whole turns a round, and every second horse is high when its
 * neighbours are low. The park, the ride along and the model (art/models/rides/carousel.js) read these numbers.
 */
import RIDE from '../../shared/catalog/rides/carousel.js';
import { BESIDE, STRADDLE } from '../../shared/seats.js';
import { WALK, angleOf, endOf, friendPart, livePart, lotOf, onRing, onRingInto, partList, rideShow, soft, speedOf, turn01, walk } from './form.js';

export const CAROUSEL = Object.freeze({
  /** The floor that turns: its radius and how high it lies; the step round it, the roof. */
  floor: 1.3,
  deck: 0.2,
  step: 1.4,
  roof: 1.5,
  /** The lower edge of the boards, and where the arms under the roof run. */
  boards: 1.8,
  arms: 2.02,
  /** Everything that carries somebody stands this far from the middle. */
  ring: 0.88,
  chariotRing: 0.85,
  /** Eight places would be a quarter turn each; six horses and a chariot make seven. */
  places: 7,
  /** The chariot waits at the back, where nobody has to walk past it: turn 0.5. The horses follow it round. */
  first: 0.5,
  /** Whole turns of a round, so that it stops where it started. Calm: one. */
  turns: 2,
  calmTurns: 1,
  /** A horse goes up and down this far to each side, four times a turn. */
  bob: 0.06,
  bobs: 4,
  /** The horse's saddle above the floor under its pole, and the bench of the chariot. */
  saddle: 0.49,
  bench: 0.15,
});

/** Softly to full speed in 5 s and to a stop in 6 s, of 33.6 s that it moves: a turn in 14 s. */
const UP = 5 / 33.6;
const DOWN = 6 / 33.6;

const HORSES = CAROUSEL.places - 1;
const LOT = lotOf(RIDE);
/** How far from the middle somebody walks on the floor: outside the riders and their horses. */
const WALK_RING = 1.225;

/** How far round the ride is at `k`, in turns. */
export function angleAt(k, calm) {
  return turn01((calm ? CAROUSEL.calmTurns : CAROUSEL.turns) * soft(k < 0 ? 0 : k, UP, DOWN));
}

/** How far round a place is: 0 the chariot, 1 to 6 the horses. */
const placeAt = (i, angle) => turn01(CAROUSEL.first + i / CAROUSEL.places + angle);

/** The walk from the exit to a place as it stands at rest, on the floor. */
const fromExit = (i) => walk({ gate: LOT.exit, ring: WALK_RING, floor: CAROUSEL.deck, avoid: CAROUSEL.first },
  [...onRing(placeAt(i, 0), CAROUSEL.ring), CAROUSEL.deck, 0]).length;

/**
 * Which place seat `n` of the six horses is: the nearest to the exit first. Riders leave one tick after each other in
 * the order of their seats, so who walks past a horse does so after its rider got down.
 */
export const PLACE_OF = Object.freeze(Array.from({ length: HORSES }, (_, i) => i + 1).sort((a, b) => fromExit(a) - fromExit(b)));

/** How high horse `i` (1 to 6) is above its middle: neighbours are half a cycle apart. */
export function bobOf(i, angle, calm) {
  if (calm) return 0;
  return -CAROUSEL.bob * Math.cos(Math.PI * 2 * (CAROUSEL.bobs * angle + (i % 2) * 0.5));
}

const at = [0, 0, 0, 0];
const middle = [0, 0];
const beside = [0, 0];

/**
 * Seat `n`: 0 to 5 on the horses (`PLACE_OF`), 6 and 7 in the chariot, 6 nearer the middle. x, y, height, turn.
 * @param {number} n @param {number} k @param {number} _round @param {boolean} calm
 */
function seatAt(n, k, _round, calm) {
  const angle = angleAt(k, calm);
  const horse = n < HORSES;
  const place = horse ? PLACE_OF[n] : 0;
  const round = placeAt(place, angle);
  const heading = turn01(round + 0.25);
  const { 0: x, 1: y } = onRingInto(middle, round, horse ? CAROUSEL.ring : CAROUSEL.chariotRing);
  // In the chariot side by side; on a horse behind the pole.
  const { 0: ax, 1: ay } = horse ? onRingInto(beside, heading, -STRADDLE.reach) : onRingInto(beside, round, (n === HORSES ? -0.5 : 0.5) * BESIDE);
  at[0] = x + ax;
  at[1] = y + ay;
  at[2] = CAROUSEL.deck + (horse ? CAROUSEL.saddle + bobOf(place, angle, calm) : CAROUSEL.bench);
  at[3] = heading;
  return at;
}

const list = partList(2 + HORSES * 2 + 2);

function parts(k, _round, calm) {
  const angle = angleAt(k, calm);
  let p = 0;
  livePart(list[p++], 'carousel-deck', 0, 0, 0, angle);
  livePart(list[p++], 'carousel-top', 0, 0, 0, angle);
  for (let i = 1; i <= HORSES; i++) {
    const round = placeAt(i, angle);
    const { 0: x, 1: y } = onRingInto(middle, round, CAROUSEL.ring);
    livePart(list[p++], 'carousel-pole', x, y, CAROUSEL.deck, round);
    const horse = i % 2 ? 'carousel-horse' : 'carousel-horse-cream';
    livePart(list[p++], horse, x, y, CAROUSEL.deck + bobOf(i, angle, calm), turn01(round + 0.25));
  }
  const round = placeAt(0, angle);
  const { 0: x, 1: y } = onRingInto(middle, round, CAROUSEL.chariotRing);
  livePart(list[p++], 'carousel-chariot', x, y, CAROUSEL.deck, turn01(round + 0.25));
  friendPart(list[p], LOT, k, calm);
  return list;
}

/** The place in the chariot on the outer side, and how far along the ring its rider steps aside for the other. */
const OUTER = HORSES + 1;
const ASIDE = 0.55;

const show = rideShow({
  kind: 'carousel',
  speed: (k) => speedOf(k, UP, DOWN),
  parts,
  seat: seatAt,
  // The list of `parts`: floor, roof, then a pole and a horse for each place, then the chariot.
  on: (n) => (n < HORSES ? 1 + PLACE_OF[n] * 2 : 2 + HORSES * 2),
  way: { spec: RIDE, ring: WALK_RING, floor: CAROUSEL.deck, avoid: CAROUSEL.first },
});

/**
 * Getting out of the chariot. The one on the inner side leaves first, and past the other's seat. So the one on the
 * outer side gets up as soon as it stops, steps aside on the floor, waits, and follows.
 */
function outerLeaves() {
  const seat = seatAt(OUTER, 1, 0, false).slice();
  const b = angleOf(seat[0], seat[1]);
  const to = [...onRing(b, WALK_RING), CAROUSEL.deck, 0];
  const path = walk({ gate: LOT.exit, ring: WALK_RING, floor: CAROUSEL.deck, avoid: CAROUSEL.first }, to);
  // The way from the gate to the seat's place on the ring goes this way round; aside is a little further.
  const sign = turn01(b - angleOf(LOT.exit[0], LOT.exit[1]) + 0.5) < 0.5 ? -1 : 1;
  const wait = onRing(b + (sign * ASIDE) / (WALK_RING * Math.PI * 2), WALK_RING);
  return { seat, wait, path, back: angleOf(to[0] - wait[0], to[1] - wait[1]), length: ASIDE + path.length };
}

const LEAVE = outerLeaves();
const out = [0, 0, 0, 0, 0];
const rider = show.rider;

show.rider = (n, round, t, nth = 0, calm = false) => {
  const end = endOf(round);
  if (n !== OUTER || t <= end + 0.5) return rider(n, round, t, nth, calm);
  const { seat, wait, path, back, length } = LEAVE;
  const [sx, sy, sh] = seat;
  const step = Math.min(1, ((t - end - 0.5) * WALK) / Math.hypot(wait[0] - sx, wait[1] - sy));
  // How far the way to the gate still is, so that they are there one tick after the other.
  const left = Math.max(0, (round.to + n - t) * WALK);
  out[4] = 1;
  if (step < 1 || left >= length) {
    out[0] = sx + (wait[0] - sx) * step;
    out[1] = sy + (wait[1] - sy) * step;
    out[2] = sh + (CAROUSEL.deck - sh) * step + Math.sin(step * Math.PI) * 0.08;
    out[3] = step < 1 ? angleOf(wait[0] - sx, wait[1] - sy) : back;
    return out;
  }
  if (left > path.length) {
    const u = (left - path.length) / ASIDE;
    const to = path.at(1, out);
    out[0] = to[0] + (wait[0] - to[0]) * u;
    out[1] = to[1] + (wait[1] - to[1]) * u;
    out[3] = back;
  } else {
    path.at(Math.min(0.999, left / path.length), out);
    out[3] = turn01(out[3] + 0.5);
  }
  out[4] = 1;
  return out;
};

export default show;
