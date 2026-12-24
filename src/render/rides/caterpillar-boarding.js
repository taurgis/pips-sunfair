/**
 * @file Getting on and off the caterpillar train. Everybody uses the station, the outer side of the train. Each walks
 * from the gate onto the platform, along it to their wagon and steps over its side. To get on, the outer rider walks a
 * little past the wagon and waits, so that the inner one can step across the empty seat first. To get off, the outer
 * rider goes first and the inner one follows. The last wagon is the first to be full and to empty, so nobody passes
 * anybody.
 */
import { trackAt } from './caterpillar-track.js';
import { PLATFORM, SEAT, WAGONS } from './caterpillar-shape.js';
import { lotOf, movingOf, WALK } from './form.js';
import spec from '../../shared/catalog/rides/caterpillar-train.js';

/** How far out from the middle of the track one walks on the platform. */
export const PATH = 0.5;
/** Where along the track the way in comes onto the platform. */
export const ENTRY_AT = 4.0;
/** How far the outer rider goes on past their wagon, towards the tail, while the inner one gets in. */
const STAND_ASIDE = 0.4;
/** How high a step over the side of a wagon goes, above the higher of the two floors. */
const HOP = 0.34;

const TAU = Math.PI * 2;
const lot = lotOf(spec);
const headingOf = (dx, dy) => (((Math.atan2(dx, dy) / TAU) % 1) + 1) % 1;

/** Points along the station from `a` to `b` of the track, on the platform. */
function along(a, b) {
  const n = Math.max(1, Math.ceil(Math.abs(b - a) / 0.08));
  return Array.from({ length: n + 1 }, (_, i) => {
    const p = trackAt(a + ((b - a) * i) / n, PATH);
    return [p[0], p[1], PLATFORM];
  });
}

/**
 * A walk through points [x, y, height]. A step in `hops` (the number of the point where it ends) goes over the side of a
 * wagon, looking at `face` once it is over.
 */
function route(points, hops = new Map()) {
  const ends = [0];
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1];
    const [bx, by] = points[i];
    ends.push(ends[i - 1] + Math.hypot(bx - ax, by - ay) + (hops.has(i) ? 0.1 : 0));
  }
  const length = ends[ends.length - 1];
  return {
    length,
    at(far, out) {
      const d = Math.max(0, Math.min(length, far));
      let i = 1;
      while (i < ends.length - 1 && ends[i] < d) i++;
      const s = ends[i] > ends[i - 1] ? (d - ends[i - 1]) / (ends[i] - ends[i - 1]) : 1;
      const a = points[i - 1];
      const b = points[i];
      out[0] = a[0] + (b[0] - a[0]) * s;
      out[1] = a[1] + (b[1] - a[1]) * s;
      out[2] = a[2] + (b[2] - a[2]) * s;
      out[3] = headingOf(b[0] - a[0], b[1] - a[1]);
      if (hops.has(i)) {
        const face = hops.get(i);
        // over the side: up first, so that the feet clear it
        out[2] += Math.sin(Math.PI * s) * HOP;
        if (face !== null && s > 0.6) out[3] = face;
      }
      return out;
    },
  };
}

/** Where along the track one steps in or out of wagon `wagon`, counted from the tail. */
export const boardsAt = (wagon) => WAGONS[wagon].at - SEAT.back;

/** The ways of one seat: `sat` is x, y, height, heading of the seat. */
function waysOf(sat, wagon, outer) {
  const seatPoint = [sat[0], sat[1], sat[2]];
  const back = boardsAt(wagon);
  const door = [lot.door[0], lot.door[1], 0];
  const exit = [lot.exit[0], lot.exit[1], 0];
  const entry = trackAt(ENTRY_AT, PATH);
  const way = [door, [entry[0], entry[1], PLATFORM], ...along(ENTRY_AT, back).slice(1)];
  const board = way[way.length - 1];
  // the last wagon sits next to the way out: everybody goes down from there
  const leave = route([seatPoint, ...along(back, boardsAt(0)), exit], new Map([[1, null]]));
  const enter = route([...way, seatPoint], new Map([[way.length, sat[3]]]));
  // how long the last step is, over the side of the wagon into the seat
  const hop = Math.hypot(board[0] - sat[0], board[1] - sat[1]) + 0.1;
  if (!outer) return { enter, leave, hop };
  const aside = along(back, back - STAND_ASIDE);
  return {
    enter,
    leave,
    past: route([...way, ...aside.slice(1)]),
    back: route([...aside.reverse(), seatPoint], new Map([[aside.length, sat[3]]])),
    hop,
  };
}

/**
 * The `rider` of the train.
 * @param {(n: number, k: number, round: number, calm: boolean, t: number) => number[]} seat
 * @param {import('../../contracts/picture.js').RideShow} shared
 */
export function boarding(seat, shared) {
  const ways = Array.from({ length: spec.seats }, (_, n) => waysOf([...seat(n, 0, 0, false, 0)], n >> 1, n % 2 === 0));
  /** x, y, height, turn, whether they walk, and the pitch and roll of a seat. */
  const out = [0, 0, 0, 0, 0, 0, 0];
  const walking = (path, far) => {
    path.at(far, out);
    out[4] = 1;
    out[5] = out[6] = 0;
    return out;
  };
  function sitting(n, k, t, nth, calm) {
    const at = shared.carry(n, k, t, nth, calm);
    for (let i = 0; i < 7; i++) out[i] = at[i];
    return out;
  }
  /** Where the walk onto the ride has got: `since` ticks after rider `n` came to the door. */
  function comingIn(n, round, since, t, nth, calm) {
    const { enter, past, back } = ways[n];
    const far = since * WALK;
    if (!past || !(round.seats[n + 1] >= 0)) return far < enter.length ? walking(enter, far) : sitting(n, 0, t, nth, calm);
    // the inner one comes two ticks later; once they are a step off the platform, back and in
    const next = ways[n + 1].enter;
    const free = 2 + (next.length - ways[n + 1].hop + STAND_ASIDE) / WALK;
    if (since < free) {
      walking(past, far);
      // standing there, one looks back at the wagon
      if (far >= past.length) out[3] = (out[3] + 0.5) % 1;
      return out;
    }
    const gone = (since - free) * WALK;
    return gone < back.length ? walking(back, gone) : sitting(n, 0, t, nth, calm);
  }
  return (n, round, t, nth = 0, calm = false) => {
    const [start, end] = movingOf(round);
    if (t < start) return comingIn(n, round, Math.max(0, t - (round.from + 2 * n + 1)), t, nth, calm);
    if (t <= end) return sitting(n, shared.time(round, t), t, nth, calm);
    // everybody is at the way out one tick after another, the first as the round ends
    const far = (t - round.to - n) * WALK + ways[n].leave.length;
    return far <= 0 ? sitting(n, 1, t, nth, calm) : walking(ways[n].leave, far);
  };
}
