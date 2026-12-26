/**
 * @file The lily boats (docs/rides/lily-boats.md): two leaf boats of four go round the water that the child drew, pulled by a
 * rope that nobody sees, with the quay on their left. Every quay has its own show (`of`), made from its way.
 */
import { turnDir } from '../../shared/catalog/index.js';
import { N } from '../../shared/iso.js';
import { BESIDE } from '../../shared/seats.js';
import { ARCH, SURFACE } from '../../shared/water.js';
import spec from '../../shared/catalog/rides/lily-boats.js';
import { endOf, friendPart, livePart, lotOf, partList, soft, speedOf, startOf, turn01 } from './form.js';
import { lineOf } from './lily-boats-line.js';
import { createWalks } from './lily-boats-walks.js';

const TAU = Math.PI * 2;
const BOATS = 2;
/** From one boat to the next, middle to middle. */
export const GAP = 1.5;
const SOFT = [0.1, 0.12];
/** A seat, from the middle of its boat: ahead, and aside. The floor of who sits there is `SEAT_UP` over the water. */
export const SEATS = [[0.15, BESIDE / 2 + 0.014], [-0.23, BESIDE / 2 + 0.014]];
const SEAT_UP = 0.1;
/** Two degrees out of a bend, and 0.02 tiles up and down in 2.5 s. */
const LEAN = 2 / 360;
const BOB = 0.01;
const BOBS = 2.5;
/** How far the front riders lean back to look up at an arch, of a turn. */
const LOOK_UP = 0.02;
const STROKES = 2;
/*
 * While somebody rides along, the two in front turn to each other now and then, so that a child sees their faces. One at
 * a time: both at once would bring their noses together. `TURN`: so far of a turn. `GLANCES`: from when to when, as
 * shares of the moving time, the far one and the near one by turns. `ROUND`: so long it takes to turn, as such a share.
 * `ROOM`: turned, they sit so much higher and nearer the middle, or a spine or an ear would go into the rim of the leaf.
 */
const TURN = 0.27;
const ROUND = 0.06;
const ROOM = Object.freeze({ up: 0.04, inward: 0.02 });
const GLANCES = [[0.04, 0.24], [0.28, 0.48], [0.52, 0.72], [0.76, 0.96]];
/** How far round the far or the near one is at `k`, 0 to 1, without a jolt. */
function glance(k, far) {
  let most = 0;
  for (let i = far ? 1 : 0; i < GLANCES.length; i += 2) {
    const [from, to] = GLANCES[i];
    most = Math.max(most, Math.min(1, Math.min(k - from, to - k) / ROUND));
  }
  return most * most * (3 - 2 * most);
}
const FOAM = SURFACE + 0.012;
const lot = lotOf(spec);

/** A round of water behind a quay at (10, 10): where a ride without a way of its own sails, on its page and in the tray. */
const DEMO = (() => {
  const way = [];
  const at = (x, y) => way.push(y * N + x);
  for (let x = 13; x >= 8; x--) at(x, 9);
  for (let y = 8; y >= 6; y--) at(8, y);
  for (let x = 9; x <= 15; x++) at(x, 6);
  for (let y = 7; y <= 9; y++) at(15, y);
  at(14, 9);
  return way;
})();

/** The boat of a seat. The first to come go to the boat that leaves first, the farthest from the way in. */
const boatOf = (n) => n >> 2;
/** Whether a seat is on the side away from the quay: who comes first takes it, so that nobody climbs over anybody. */
const isFar = (n) => n % 2 === 0;

/**
 * @param {{ x: number, y: number, face?: number, boats: { way: number[] } }} ride
 * @param {((x: number, y: number) => number)|undefined} lift how high a bridge lies over a place
 */
function showOf(ride, lift) {
  const face = ride.face ?? 0;
  const line = lineOf(ride.boats.way);
  const [w, h] = face % 2 ? [spec.h, spec.w] : [spec.w, spec.h];
  const middle = [ride.x + w / 2, ride.y + h / 2];
  const back = (4 - face) % 4;
  const list = partList(1 + BOATS + BOATS * (2 * STROKES + 1));
  /* The boats and their foam are far from the quay: they are drawn round a middle of their own. */
  for (let i = 1; i < list.length; i++) Object.assign(list[i], { away: true });
  const probe = [0, 0, 0, 0];
  const aft = [0, 0, 0, 0];

  /** A place on the way in the measures of the ride as it looks south: x, y and the turn of the way there. */
  function onWay(s, into) {
    line.at(s, probe);
    const [x, y] = turnDir([probe[0] - middle[0], probe[1] - middle[1]], back);
    const [dx, dy] = turnDir([probe[2], probe[3]], back);
    into[0] = x;
    into[1] = y;
    into[2] = turn01(Math.atan2(dx, dy) / TAU);
    return into;
  }
  const gone = (k) => soft(k, SOFT[0], SOFT[1]) * line.length;
  /* The boats lie at the two ends of the quay: the middle of the quay is two tiles along it. */
  const rest = (j) => line.quay + 1 + (j ? -GAP / 2 : GAP / 2);
  /** The turn from `a` to `b`, the short way: to the left is more than nothing. */
  const bend = (a, b) => turn01(b - a + 0.5) - 0.5;

  const ahead = [0, 0, 0];
  const behind = [0, 0, 0];
  const place = [0, 0, 0];
  /** Boat `j` at `k` of the moving time and at tick t: x, y, height, turn, and how far it leans. */
  function boatAt(j, k, t, calm, into) {
    const s = rest(j) + gone(k);
    onWay(s, place);
    /* The bow turns first and the stern follows: it looks from a place behind its middle to one ahead. */
    onWay(s + 0.34, ahead);
    onWay(s - 0.34, behind);
    into[0] = place[0];
    into[1] = place[1];
    into[2] = SURFACE + (calm ? 0 : BOB * Math.sin(((t * 0.6) / BOBS) * TAU + j * 2.1));
    into[3] = turn01(Math.atan2(ahead[0] - behind[0], ahead[1] - behind[1]) / TAU);
    const out = Math.max(-1, Math.min(1, bend(behind[2], ahead[2]) / 0.2));
    into[4] = calm ? 0 : LEAN * out * speedOf(k, SOFT[0], SOFT[1]);
    return into;
  }

  /** How much an arch is over the way round `s`, 0 to 1, softly: who sits in front looks up at it. */
  function arched(s) {
    if (!lift) return 0;
    let sum = 0;
    for (let i = -4; i <= 4; i++) {
      line.at(s + i * 0.14, aft);
      sum += (5 - Math.abs(i)) * Math.min(1, lift(aft[0], aft[1]) / ARCH);
    }
    return Math.min(1, sum / 16);
  }

  /** How far under an arch the place (x, y) of the park is, 0 to 1, rising evenly on the way there. */
  function under(x, y) {
    if (!lift) return 0;
    let most = 0;
    for (let j = Math.floor(y) - 1; j <= Math.floor(y) + 1; j++) {
      for (let i = Math.floor(x) - 1; i <= Math.floor(x) + 1; i++) {
        const off = Math.hypot(Math.max(0, i - x, x - i - 1), Math.max(0, j - y, y - j - 1));
        const near = Math.max(0, Math.min(1, (0.8 - off) / 0.7));
        most = Math.max(most, near * near * (3 - 2 * near) * Math.min(1, lift(i + 0.5, j + 0.5) / ARCH));
      }
    }
    return most;
  }

  const hull = [0, 0, 0, 0, 0];
  const sat = [0, 0, 0, 0, 0, 0];
  function seat(n, k, t, calm) {
    const j = boatOf(n);
    boatAt(j, k, t, calm, hull);
    const [fore, aside] = SEATS[(n >> 1) & 1];
    // The quay is on the left, so the far seat is the right one.
    const side = isFar(n) ? -aside : aside;
    const sin = Math.sin(hull[3] * TAU);
    const cos = Math.cos(hull[3] * TAU);
    sat[0] = hull[0] + sin * fore + cos * side;
    sat[1] = hull[1] + cos * fore - sin * side;
    sat[2] = hull[2] + SEAT_UP;
    sat[3] = hull[3];
    sat[4] = (n & 2) === 0 && k > 0 && k < 1 ? -LOOK_UP * arched(rest(j) + gone(k) + 0.45) : 0;
    sat[5] = hull[4];
    return sat;
  }

  const walks = createWalks(lot, seat);

  const out = [0, 0, 0, 0, 0, 0, 0, 0];
  function carry(n, k, t = 0, nth = 0, calm = false) {
    const at = seat(n, k, t, calm);
    for (let i = 0; i < 4; i++) out[i] = at[i];
    out[4] = 0;
    out[5] = at[4];
    out[6] = at[5];
    out[7] = 0;
    return out;
  }
  const time = (round, t) => Math.max(0, Math.min(1, (t - startOf(round)) / (endOf(round) - startOf(round))));
  const loud = (k) => (k <= 0 ? 0 : speedOf(k, SOFT[0], SOFT[1]));

  const spot = [0, 0, 0];
  const foam = [0, 0, 0, 0, 0];
  function parts(k, round, calm, t) {
    let i = 0;
    friendPart(list[i++], lot, k, calm);
    const now = Math.max(0, k);
    for (let j = 0; j < BOATS; j++) {
      boatAt(j, now, t, calm, foam);
      livePart(list[i++], 'lily-boat', foam[0], foam[1], foam[2], foam[3], 0, turn01(foam[4]));
    }
    /* Water has no pictures to swap and no part is ever added: the foam slides out from under the stern as a boat gets
       going, and back under it when it lies still, where the hull hides it. */
    const fast = calm ? 0 : loud(k);
    for (let j = 0; j < BOATS; j++) {
      const s = rest(j) + gone(now);
      for (let n = 0; n < STROKES; n++) {
        for (const side of [1, -1]) {
          onWay(s - fast * (0.6 + n * 0.14), spot);
          const wide = fast * (0.11 + n * 0.11) * side;
          livePart(list[i++], 'lily-wake', spot[0] + Math.cos(spot[2] * TAU) * wide, spot[1] - Math.sin(spot[2] * TAU) * wide,
            FOAM, turn01(spot[2] - 0.08 * side), 0, 0, `${n}`);
        }
      }
      /* A ring where it turns, off the outer side of the stern. */
      onWay(s + 0.34, ahead);
      onWay(s - 0.34, behind);
      const turning = fast * Math.max(-1, Math.min(1, bend(behind[2], ahead[2]) / 0.2));
      onWay(s - Math.abs(turning) * 0.6, spot);
      // Outwards in a bend to the left is to the right of the boat.
      const wide = -turning * 0.24;
      livePart(list[i++], 'lily-wake', spot[0] + Math.cos(spot[2] * TAU) * wide, spot[1] - Math.sin(spot[2] * TAU) * wide,
        FOAM, 0, 0, 0, 'r');
    }
    return list;
  }

  const made = {
    kind: 'lily-boats',
    still: 'e',
    frame: () => 'e',
    loud,
    time,
    parts,
    /** The middle between the two boats, in the park: what is far from the quay is drawn round it. */
    middle(k, into) {
      onWay(line.quay + 1 + gone(Math.max(0, k)), spot);
      [into[0], into[1]] = face ? turnDir([spot[0], spot[1]], face) : spot;
      return into;
    },
    on: (n) => 1 + boatOf(n),
    under,
    carry,
    rider(n, round, t, nth = 0, calm = false) {
      const start = startOf(round), end = endOf(round);
      const walking = t < start ? walks.in(n, t, round) : t > end ? walks.out(n, t, round) : null;
      if (walking) return walking;
      return carry(n, t < start ? 0 : t > end ? 1 : time(round, t), t, nth, calm);
    },
    /** For the tests: the boats themselves. */
    boat: (j, k, t = 0, calm = true) => boatAt(j, k, t, calm, [0, 0, 0, 0, 0]),
  };
  /** As `rider`, and while the boats sail the two in front look at each other now and then. */
  function glancing(n, round, t, nth = 0, calm = false) {
    const at = made.rider(n, round, t, nth, calm);
    const front = (n & 2) === 0;
    const much = front && t >= startOf(round) && t <= endOf(round) ? glance(time(round, t), isFar(n)) : 0;
    if (!much) return at;
    // Room comes before the turn does: a nose would meet the rim already a third of the way round.
    const room = Math.min(1, much * 3);
    // The far one sits to the right of the boat as it looks on, the near one to the left (`seat` above).
    const inward = (isFar(n) ? room : -room) * ROOM.inward;
    at[0] += Math.cos(at[3] * TAU) * inward;
    at[1] -= Math.sin(at[3] * TAU) * inward;
    at[2] += room * ROOM.up;
    at[3] += (isFar(n) ? TURN : -TURN) * much;
    return at;
  }
  made.ridden = { ...made, ridden: undefined, rider: glancing };
  return made;
}

/** boats of a ride → its show */
const shows = new WeakMap();
const bare = showOf({ x: 10, y: 10, boats: { way: DEMO } }, undefined);

export default Object.freeze({
  ...bare,
  /** The show of this quay, over this way. @param {any} ride @param {(x: number, y: number) => number} [lift] */
  of(ride, lift) {
    if (!ride?.boats) return this;
    let known = shows.get(ride.boats);
    if (!known || known.lift !== lift) shows.set(ride.boats, (known = { lift, show: showOf(ride, lift) }));
    return known.show;
  },
});
