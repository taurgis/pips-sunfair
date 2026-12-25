/**
 * @file The ways of who gets on and off the lily boats: from the gate along the quay to its edge beside the seat, and a hop
 * down into the boat. Nobody can walk on water, and nobody climbs over anybody: the far seat of a pair is taken first and
 * left last.
 */
import { GET_OFF, GET_ON, WALK, turn01 } from './form.js';

const TAU = Math.PI * 2;
/** The lane along the quay and its edge, from the middle of the ride, and how high its deck lies. */
const LANE = -0.4;
/** The booth stands behind the way in: who comes in passes before it, and only from here on goes as deep as the lane. */
const BEFORE_BOOTH = -0.29;
const PAST_BOOTH = 1.3;
export const EDGE = -0.88;
export const DECK_TOP = 0.1;
/** Ticks that a hop down into a boat or up out of it takes, and how high it goes. */
const HOP = 1.4;
const HOP_UP = 0.24;
/**
 * Where on the edge somebody stands before their hop, ahead of or behind their seat, so that no two stand in one place:
 * front far, front near, back far, back near.
 */
const ASIDE = [-0.085, -0.45, 0.335, -0.072];

const heightAt = (y) => DECK_TOP * Math.max(0, Math.min(1, (-0.17 - y) / 0.12));

/** A way of corners, with how far along each corner lies. */
function cornered(points) {
  const gone = [0];
  for (let i = 1; i < points.length; i++) gone.push(gone[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  return { points, gone, length: gone[points.length - 1] };
}

/**
 * @param {{ door: number[], exit: number[] }} lot
 * @param {(n: number, k: number, t: number, calm: boolean) => number[]} seat where somebody sits: x, y, height, turn
 */
export function createWalks(lot, seat) {
  const at = [0, 0, 0, 0, 1, 0, 0, 0];
  const sat = [0, 0, 0, 0];

  /** From the gate to the edge beside seat `n`: the way in as it is, the way out from its end to its start. */
  function route(n, out) {
    const to = seat(n, out ? 1 : 0, 0, true);
    const gate = out ? lot.exit : lot.door;
    // The boats lie bow to the west, so ahead is to -x.
    const x = to[0] + ASIDE[n % 4];
    const down = out ? [[gate[0], LANE]] : [[gate[0], BEFORE_BOOTH], [Math.max(x, PAST_BOOTH), LANE]];
    return cornered([gate, ...down, [x, LANE], [x, EDGE]]);
  }
  const ways = new Map();
  function wayOf(n, out) {
    const key = n * 2 + (out ? 1 : 0);
    let way = ways.get(key);
    if (!way) ways.set(key, (way = route(n, out)));
    return way;
  }

  /** `far` tiles from the gate along a way, looking on, or back to where it came from. */
  function along({ points, gone, length }, far, back) {
    const on = Math.max(0, Math.min(length, far));
    let i = 1;
    while (i < points.length - 1 && gone[i] < on) i++;
    const k = (on - gone[i - 1]) / (gone[i] - gone[i - 1] || 1);
    const [a, b] = [points[i - 1], points[i]];
    at[0] = a[0] + (b[0] - a[0]) * k;
    at[1] = a[1] + (b[1] - a[1]) * k;
    at[2] = heightAt(at[1]);
    at[3] = turn01(Math.atan2(b[0] - a[0], b[1] - a[1]) / TAU + (back ? 0.5 : 0));
    at[4] = 1;
    at[5] = at[6] = at[7] = 0;
    return at;
  }

  /** A hop between the edge and the seat: `s` 0 on the edge, 1 in the seat. `way`: 1 down into the boat, -1 up out of it. */
  function hop({ points }, n, k, t, calm, s, way) {
    const [x, y] = points[points.length - 1];
    const to = seat(n, k, t, calm);
    for (let i = 0; i < 4; i++) sat[i] = to[i];
    at[0] = x + (sat[0] - x) * s;
    at[1] = y + (sat[1] - y) * s;
    at[2] = DECK_TOP + (sat[2] - DECK_TOP) * s + 4 * HOP_UP * s * (1 - s);
    at[3] = turn01(Math.atan2((sat[0] - x) * way, (sat[1] - y) * way) / TAU);
    at[4] = 1;
    at[5] = at[6] = at[7] = 0;
    return at;
  }

  /** When somebody leaves their seat and when they set off from the edge, to be at the gate `n` ticks after the round. */
  function leaving(n, round) {
    const { length } = wayOf(n, true);
    const pace = Math.max(WALK, length / (GET_OFF + n + 1.5));
    const sets = round.to + n - length / pace;
    if (n % 2 === 1) {
      /* The one on the near side is out first and waits a step aside, before the far one hops over their seat. */
      const far = leaving(n - 1, round);
      return { pace, sets, out: Math.min(sets - HOP, far.out - HOP - 0.2) };
    }
    return { pace, sets, out: sets - HOP };
  }

  return {
    /** The way in at tick t, or null from when they sit. */
    in(n, t, round) {
      const way = wayOf(n, false);
      // Two ticks after the one before, and everybody has at least these ticks: the ride starts that long after them.
      const since = t - (round.from + 2 * n + 1);
      const pace = Math.max(WALK, way.length / (GET_ON + 1 - HOP - 0.05));
      const walks = way.length / pace;
      if (since >= walks + HOP) return null;
      if (since <= walks) return along(way, since * pace, false);
      return hop(way, n, 0, t, false, (since - walks) / HOP, 1);
    },
    /** The way out at tick t, or null while still in the seat. */
    out(n, t, round) {
      const { pace, sets, out } = leaving(n, round);
      if (t <= out) return null;
      const way = wayOf(n, true);
      if (t < out + HOP) return hop(way, n, 1, t, false, 1 - (t - out) / HOP, -1);
      return along(way, way.length - Math.max(0, t - sets) * pace, true);
    },
  };
}
