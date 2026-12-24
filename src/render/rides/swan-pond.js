/**
 * @file The swan pond (docs/rides/swan-pond.md): four swan boats of two go one lap round a bean-shaped way,
 * clockwise. They leave one after the other and glide a long time before they lie still, each where it was.
 *
 * Nobody can walk on water, so everybody gets on where their boat rests: at the stage, or from the bank beside it.
 * In and out is two to a boat. The first of a pair takes the far seat and the second the near one, so nobody climbs
 * over anybody. Getting out, the one in the near seat hops out first and waits a step behind, and then the other
 * hops over the empty seat and walks ahead.
 */
import { GET_OFF, GET_ON, WALK, endOf, friendPart, livePart, lotOf, partList, rideShow, soft, speedOf, startOf, turn01 } from './form.js';
import { BANK_LENGTH, LAP, RESTS, SEAT, bankAt, bankNear, headingAt, heightAt, roundedByDoor, wayAt } from './swan-pond-ground.js';
import spec from '../../shared/catalog/rides/swan-pond.js';

const TAU = Math.PI * 2;
/** Ticks that the ride moves in every round. */
const MOVE = spec.round - GET_ON - GET_OFF;
/** A boat leaves this long after the one before, and is under way this long: a lap of about 31 s. */
const STAGGER = 0.8;
/** How far a boat leans out in a bend: two degrees. */
const LEAN = 2 / 360;
const UNDER_WAY = 52;
const SOFT = [0.22, 0.4];
/** Ticks that a hop into a boat or out of it takes, and how high it goes: over the wing. */
const HOP = 1.2;
const HOP_UP = 0.26;
/** The boats in the order in which they set off: the one at the stage first. */
const ORDER = [0, 1, 2, 3];

/** How far boat `j` has come at `k` of the moving time, 0 to 1 of a lap. */
export function lapOf(j, k) {
  return soft((k * MOVE - ORDER[j] * STAGGER) / UNDER_WAY, SOFT[0], SOFT[1]);
}

const speed = (j, k) => speedOf((k * MOVE - ORDER[j] * STAGGER) / UNDER_WAY, SOFT[0], SOFT[1]);

const bob = (j, t, calm) => (calm ? 0 : 0.01 * Math.sin(((t * 0.6) / 2.5) * TAU + j * 1.9));

const at = [0, 0];
/** Where boat `j` is at `k` and tick `t`: x, y, height, turn. */
export function boatAt(j, k, t, calm, out = [0, 0, 0, 0, 0]) {
  const u = RESTS[j] + lapOf(j, k);
  wayAt(u, at);
  out[0] = at[0];
  out[1] = at[1];
  out[2] = bob(j, t, calm);
  out[3] = headingAt(u);
  /* Outwards is the boat's own right, so a lean out of the bend is a roll with the clock. */
  const bend = Math.abs(((headingAt(u + 0.3 / LAP) - out[3] + 1.5) % 1) - 0.5);
  out[4] = calm ? 0 : turn01(-LEAN * speed(j, k) * Math.min(1, bend / 0.12));
  return out;
}

/** A place on a boat, `ahead` of its middle and `out` towards the bank (which is on the same side all the way). */
function onBoat(boat, ahead, out, into) {
  const sin = Math.sin(boat[3] * TAU);
  const cos = Math.cos(boat[3] * TAU);
  into[0] = boat[0] + sin * ahead + cos * out;
  into[1] = boat[1] + cos * ahead - sin * out;
  return into;
}

/** Which boat a seat is in. The first to arrive go the farthest, so nobody has to pass anybody. */
const BOAT_OF = [1, 1, 2, 2, 0, 0, 3, 3];
const isNear = (n) => n % 2 === 1;

const hull = [0, 0, 0, 0, 0];
const place2 = [0, 0];
const seatOut = [0, 0, 0, 0, 0, 0];
function seat(n, k, round, calm, t) {
  const j = BOAT_OF[n];
  boatAt(j, k, t, calm, hull);
  onBoat(hull, SEAT.back, isNear(n) ? SEAT.aside : -SEAT.aside, place2);
  seatOut[0] = place2[0];
  seatOut[1] = place2[1];
  seatOut[2] = SEAT.height + hull[2];
  seatOut[3] = hull[3];
  seatOut[4] = 0;
  seatOut[5] = hull[4];
  return seatOut;
}

/* ------------------------------------------------------------------ the ways on the bank */

/**
 * For each boat: its spot on the bank, and which way round (+1 west from the door, -1 up the right side) somebody
 * comes from the door and goes to the exit.
 */
const WAYS = [{ in: 1, out: 1 }, { in: 1, out: -1 }, { in: -1, out: -1 }, { in: -1, out: 1 }];
const lot = lotOf(spec);
const exitAt = bankNear(lot.exit[0], lot.front - 0.18);
const SPOTS = RESTS.map((u, j) => {
  const rest = [...wayAt(u), 0, headingAt(u)];
  const spot = onBoat(rest, SEAT.back, 0.75, [0, 0]);
  const mid = bankNear(spot[0], spot[1]);
  /* The far seat's one lands a step ahead on the way out, the near one's a step behind: they never meet. */
  return [mid + WAYS[j].out * 0.26, mid - WAYS[j].out * 0.26];
});
const spotOf = (n) => SPOTS[BOAT_OF[n]][isNear(n) ? 1 : 0];
const run = (from, to, way) => ((((to - from) * way) % BANK_LENGTH) + BANK_LENGTH) % BANK_LENGTH;

/** Gate, the start of the path in front of it, along the path to the spot: a list of corners and its length. */
function route(n, side) {
  const gate = side === 'in' ? lot.door : lot.exit;
  const from = side === 'in' ? 0 : exitAt;
  const way = WAYS[BOAT_OF[n]][side];
  const long = run(from, spotOf(n), side === 'in' ? way : -way);
  const points = [[gate[0], gate[1]]];
  for (let s = 0; s < long; s += 0.1) points.push([...bankAt(from + (side === 'in' ? way : -way) * s)]);
  points.push([...bankAt(spotOf(n))]);
  if (side === 'out') points.forEach((point, i) => i && (points[i] = roundedByDoor(point)));
  const gone = [0];
  for (let i = 1; i < points.length; i++) gone.push(gone[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  return { points, gone, length: gone.at(-1) };
}
const ROUTES = BOAT_OF.map((_, n) => ({ in: route(n, 'in'), out: route(n, 'out') }));
/** For the tests: the length of a walk from the gate. */
export const walkLength = (n, side) => ROUTES[n][side].length;

/** `far` tiles from the gate along a route, into `out` as x, y, height, turn (the way somebody looks who comes). */
function onRoute({ points, gone }, far, out) {
  let i = 1;
  while (i < points.length - 1 && gone[i] < far) i++;
  const k = Math.max(0, Math.min(1, (far - gone[i - 1]) / (gone[i] - gone[i - 1] || 1)));
  out[0] = points[i - 1][0] + (points[i][0] - points[i - 1][0]) * k;
  out[1] = points[i - 1][1] + (points[i][1] - points[i - 1][1]) * k;
  out[2] = heightAt(out[0], out[1]);
  out[3] = turn01(Math.atan2(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]) / TAU);
  return out;
}

/** A hop from the bank into the seat: `s` 0 on the bank, 1 in the seat. */
function hop(bankSide, sat, s, out) {
  const [x, y, height] = bankSide;
  out[0] = x + (sat[0] - x) * s;
  out[1] = y + (sat[1] - y) * s;
  out[2] = height + (sat[2] - height) * s + 4 * HOP_UP * s * (1 - s);
  out[3] = turn01(Math.atan2(sat[0] - x, sat[1] - y) / TAU);
  return out;
}

const walker = [0, 0, 0, 0, 0];
const bankPlace = [0, 0, 0, 0];

/** The way in: from the door two ticks after the one before, along the bank and with a hop into the seat. */
function gettingOn(n, t, round, sat) {
  const path = ROUTES[n].in;
  const since = t - (round.from + 2 * n + 1);
  /* Everybody has at least these ticks: the ride starts 2 * riders + GET_ON after the round does. */
  const pace = Math.max(WALK, path.length / (11 - HOP - 0.01));
  const walking = path.length / pace;
  if (since >= walking + HOP) return null;
  if (since <= walking) return onRoute(path, Math.max(0, since) * pace, walker);
  onRoute(path, path.length, bankPlace);
  return hop(bankPlace, sat, (since - walking) / HOP, walker);
}

/** When somebody hops out and when they set off, so as to be at the exit at `to + n`. */
function leaving(n, round) {
  const path = ROUTES[n].out;
  /* The park moves their legs for WALK tiles a tick (render/park/rides.js): at any other pace their feet slide. */
  const pace = Math.max(WALK, path.length / (GET_OFF + n + 1.5));
  const sets = round.to + n - path.length / pace;
  if (isNear(n)) {
    /* Out before the one in the far seat, who hops over this seat. */
    const far = leaving(n - 1, round);
    return { pace, sets, out: Math.min(sets - HOP, far.out - HOP - 0.2) };
  }
  return { pace, sets, out: sets - HOP };
}

/** The way out, or null while still in the seat. */
function gettingOff(n, t, round, sat) {
  const { pace, sets, out } = leaving(n, round);
  if (t <= out) return null;
  const path = ROUTES[n].out;
  if (t < out + HOP) {
    onRoute(path, path.length, bankPlace);
    return hop(bankPlace, sat, 1 - (t - out) / HOP, walker);
  }
  onRoute(path, path.length - Math.max(0, t - sets) * pace, walker);
  walker[3] = turn01(walker[3] + 0.5);
  return walker;
}

/* ------------------------------------------------------------------ what moves */

/** Strokes of foam on each side of a wake, and the height at which foam lies: just over the pond's water. */
const STROKES = 2;
const FOAM = 0.012;
/** The boats and their numbers, then the friend in the booth, then each boat's wake and its ring. */
const list = partList(4 * 2 + 1 + 4 * (2 * STROKES + 1));
/* A number sits on its boat: the part before it (RidePart.on), so both move by the same whole pixels. */
for (let j = 0; j < 4; j++) Object.assign(list[2 * j + 1], { on: 2 * j });
const boat = [0, 0, 0, 0, 0];
const spotAt = [0, 0];

/** 0 while a boat lies or creeps, 1 from a good half of its speed, and softly between. */
function astir(fast) {
  const s = Math.max(0, Math.min(1, (fast - 0.15) / 0.45));
  return s * s * (3 - 2 * s);
}

/** How much the way bends ahead of `u`, 0 straight to 1. */
const bendAt = (u) => Math.min(1, Math.abs(((headingAt(u + 0.3 / LAP) - headingAt(u) + 1.5) % 1) - 0.5) / 0.12);

/*
 * Water has no pictures to swap and no part is ever added: the foam slides out from under the stern as a boat gets
 * going, and back under it when it lies still, where the hull hides it.
 */
function parts(k, round, calm, t) {
  const now = Math.max(0, k);
  let i = 0;
  for (let j = 0; j < 4; j++) {
    boatAt(j, now, t, calm, boat);
    livePart(list[i++], 'swan-boat', boat[0], boat[1], boat[2], boat[3], 0, boat[4]);
    livePart(list[i++], 'swan-number', boat[0], boat[1], boat[2], boat[3], 0, boat[4], `${j + 1}`);
  }
  friendPart(list[i++], lot, k, calm);
  for (let j = 0; j < 4; j++) {
    const out = calm || k <= 0 ? 0 : astir(speed(j, now));
    const u = RESTS[j] + lapOf(j, now);
    for (let w = 0; w < STROKES; w++) {
      for (const side of [1, -1]) {
        /* A V behind the boat: further back, further apart and smaller. Each stroke lies along its own line. */
        const behind = u - (out * (0.64 + w * 0.24)) / LAP;
        wayAt(behind, spotAt);
        const look = headingAt(behind);
        const wide = out * (0.14 + w * 0.13) * side;
        const [x, y] = [spotAt[0] + Math.cos(look * TAU) * wide, spotAt[1] - Math.sin(look * TAU) * wide];
        livePart(list[i++], 'swan-wake', x, y, FOAM, turn01(look - 0.08 * side), 0, 0, `${w}`);
      }
    }
    /* A ring where it turns, off the outer side of the stern. */
    const turning = out * bendAt(u);
    wayAt(u - (turning * 0.55) / LAP, spotAt);
    const look = headingAt(u);
    const wide = turning * 0.4;
    livePart(list[i++], 'swan-wake', spotAt[0] + Math.cos(look * TAU) * wide, spotAt[1] - Math.sin(look * TAU) * wide, FOAM, 0, 0, 0, 'r');
  }
  return list;
}

const show = rideShow({
  kind: 'swan-pond',
  speed: (k) => Math.max(...[0, 1, 2, 3].map((j) => speed(j, k))),
  parts,
  seat,
  on: (n) => 2 * BOAT_OF[n],
  way: { spec },
});

const riderOut = [0, 0, 0, 0, 0, 0, 0];

/** Where the rider of seat `n` is at tick `t`: x, y, height, turn, 1 while on their feet, then pitch and roll. */
function rider(n, round, t, nth = 0, calm = false) {
  const start = startOf(round), end = endOf(round);
  const k = t <= start ? 0 : t >= end ? 1 : (t - start) / (end - start);
  const sat = seat(n, k, nth, calm, t);
  const up = t < start ? gettingOn(n, t, round, sat) : t > end ? gettingOff(n, t, round, sat) : null;
  for (let i = 0; i < 4; i++) riderOut[i] = up ? up[i] : sat[i];
  riderOut[4] = up ? 1 : 0;
  riderOut[5] = 0;
  riderOut[6] = up ? 0 : sat[5];
  return riderOut;
}

export default { ...show, rider };
