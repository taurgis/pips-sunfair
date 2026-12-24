/**
 * @file How riders of the Sun Clock get on and off: from the gate over the landing into their cabin and onto their
 * bench, and out at its other side. In and out follow the corners of sun-clock-shape.js, at the speed of every ride.
 */
import { WALK, turn01 } from './form.js';
import { BENCH, CABIN, CABINS, LANDING, LOW, seatPlace, walkPoints } from './sun-clock-shape.js';

const TAU = Math.PI * 2;
const smooth = (a, b, x) => {
  const s = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return s * s * (3 - 2 * s);
};

/** How high the ground is under [x, y]: the landing, the floor of a cabin and its benches, with soft steps up. */
export function ground(x, y) {
  for (const [cx, cy] of CABINS) {
    const d = Math.hypot(x - cx, y - cy);
    if (d >= LANDING.r + 0.14) continue;
    const landing = LANDING.height * (1 - smooth(LANDING.r, LANDING.r + 0.14, d));
    const floor = 1 - smooth(CABIN.rim, CABIN.rim + 0.1, d);
    const half = BENCH.width / 2;
    const bench = (1 - smooth(half - 0.02, half + 0.07, Math.abs(Math.abs(x - cx) - BENCH.aside)))
      * (1 - smooth(BENCH.depth / 2 - 0.02, BENCH.depth / 2 + 0.07, Math.abs(y - cy)));
    return landing + (LOW - landing) * floor + BENCH.height * bench * floor;
  }
  return 0;
}

/** A walk through `points`: its length, and where somebody is after `far` tiles, into `out`: x, y, height, turn. */
export function along(points) {
  const legs = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
  const length = legs.reduce((sum, leg) => sum + leg, 0);
  return {
    length,
    at(far, out) {
      let left = Math.max(0, Math.min(length, far));
      let i = 0;
      while (i < legs.length - 1 && left > legs[i]) left -= legs[i++];
      const [a, b] = [points[i], points[i + 1]];
      const u = legs[i] ? left / legs[i] : 1;
      out[0] = a[0] + (b[0] - a[0]) * u;
      out[1] = a[1] + (b[1] - a[1]) * u;
      out[2] = ground(out[0], out[1]);
      out[3] = turn01(Math.atan2(b[0] - a[0], b[1] - a[1]) / TAU);
      return out;
    },
  };
}

const PATHS = { in: Array.from({ length: 8 }, (_, n) => along(walkPoints('in', n))),
  out: Array.from({ length: 8 }, (_, n) => along(walkPoints('out', n))) };

/** The walk of seat `n`: `side` 'in' from the gate, 'out' to the gate. */
export const pathOf = (side, n) => PATHS[side][n % 8];

/**
 * A `RideShow.rider`: they come to the gate two ticks after each other and walk to their bench; after the ride the
 * one of seat `n` is at the gate to get off `n` ticks after the round ends, as the day plan has it.
 * @param {(n: number, k: number, round: number, calm: boolean) => number[]} seat
 * @param {import('../../contracts.js').RideShow} shared
 * @param {(round: any) => number[]} movingOf
 */
export function riderOf(seat, shared, movingOf) {
  const out = [0, 0, 0, 0, 0, 0, 0];
  const walking = (path, far) => {
    path.at(far, out);
    out[4] = 1;
    out[5] = out[6] = 0;
    return out;
  };
  const sitting = (n, k, round, calm) => {
    const place = seat(n, k, round, calm);
    out[0] = place[0];
    out[1] = place[1];
    out[2] = place[2];
    out[3] = seatPlace(n).turn;
    out[4] = out[5] = out[6] = 0;
    return out;
  };
  return (n, round, t, nth = 0, calm = false) => {
    const [start, end] = movingOf(round);
    if (t < start) {
      const path = pathOf('in', n);
      const far = Math.max(0, t - (round.from + 2 * n + 1)) * WALK;
      return far >= path.length ? sitting(n, 0, nth, calm) : walking(path, far);
    }
    if (t <= end) return sitting(n, shared.time(round, t), nth, calm);
    const path = pathOf('out', n);
    const far = (t - (round.to + n)) * WALK + path.length;
    return far <= 0 ? sitting(n, 1, nth, calm) : walking(path, far);
  };
}
