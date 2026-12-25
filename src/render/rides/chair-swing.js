/**
 * @file The chair swing (docs/rides/chair-swing.md): where its crown, its chairs and its riders are at a moment. Pure
 * numbers, which the models in art/models/rides/ read too. Places are as in ./form.js. The crown goes up and turns
 * counterclockwise seen from above; the chairs hang from it and fly out as far as the speed says.
 */
import { RIDES } from '../../shared/catalog/rides/index.js';
import { angleOf, friendPart, GET_OFF, GET_ON, livePart, lotOf, partList, rideShow, speedOf, turn01 } from './form.js';

const TAU = Math.PI * 2;
const spec = RIDES['chair-swing'];

export const CHAIRS = 8;
/** The hooks: how far from the middle, how high at rest, how far the crown goes up, and the chain down to the seat. */
export const HOOKS = Object.freeze({ radius: 1.05, height: 1.7, rise: 1.2, chain: 1.35 });
/** A chair: half its width across (towards the middle and away), and how far the seat goes forward and back. */
export const SEAT = Object.freeze({ half: 0.27, deep: 0.14, back: 0.22 });
/** The first chair's place at rest, in turns: at the front two chairs hang left and right of the way in. */
export const FIRST = 0.5 / CHAIRS;

/* ------------------------------------------------------------------ the movement */

/** The seconds in which it moves: up and faster, round, slower and down. */
export const SECONDS = (spec.round - GET_ON - GET_OFF) * 0.6;
const UP = 7;
const DOWN = [24.5, 31.9];
/** Whole tenths of turns, an even number, so that every chair ends where a chair of its colour hung. */
export const TURNS = 3.5;
export const CALM_TURNS = 2;
/**
 * While somebody rides along the eyes go round with the chair, and a head should not be turned faster than 40 degrees a
 * second: then it turns one time less in the round, 36 degrees a second, and everybody ends where they would.
 */
export const RIDDEN_TURNS = TURNS - 1;
/** The area under the speed, in seconds of full speed. */
const WHOLE = UP / 2 + (DOWN[0] - UP) + (DOWN[1] - DOWN[0]) / 2;

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (u) => u * u * (3 - 2 * u);
/** ∫0^u smooth. */
const run = (u) => u * u * u - (u * u * u * u) / 2;

/** The speed at `sec`, 0 still to 1 full. */
export function speedAt(sec) {
  if (sec <= UP) return smooth(clamp01(sec / UP));
  return 1 - smooth(clamp01((sec - DOWN[0]) / (DOWN[1] - DOWN[0])));
}
/** The way gone by `sec`, in seconds of full speed. */
function gone(sec) {
  if (sec <= 0) return 0;
  if (sec <= UP) return UP * run(sec / UP);
  if (sec <= DOWN[0]) return UP / 2 + (sec - UP);
  const u = clamp01((sec - DOWN[0]) / (DOWN[1] - DOWN[0]));
  return UP / 2 + (DOWN[0] - UP) + (DOWN[1] - DOWN[0]) * (u - run(u));
}
const turnsOf = (calm, turns) => (calm ? CALM_TURNS : turns);
/** How far round the crown is at `k`, in turns. */
export const turned = (k, calm, turns = TURNS) => (k <= 0 ? 0 : (turnsOf(calm, turns) * gone(Math.min(1, k) * SECONDS)) / WHOLE);
/** How high the crown is above its place at rest. */
export function raise(k) {
  const sec = k <= 0 ? 0 : Math.min(1, k) * SECONDS;
  return HOOKS.rise * smooth(clamp01(sec / UP)) * (1 - smooth(clamp01((sec - DOWN[0]) / (DOWN[1] - DOWN[0]))));
}

/** Turns a second at full speed. */
const fullAt = (calm, turns) => turnsOf(calm, turns) / WHOLE;
/**
 * The angle of a chain out from the upright, radians, as a much bigger swing would hang at this speed:
 * tan = c·ω²·r, where r is how far out the chair then is. 35 degrees at 8.5 turns a minute.
 */
const C = (() => {
  const w = (8.5 / 60) * TAU;
  const a = (35 * Math.PI) / 180;
  return Math.tan(a) / (w * w * (HOOKS.radius + HOOKS.chain * Math.sin(a)));
})();
export function hangAt(turnsASecond) {
  const w = turnsASecond * TAU;
  let a = 0;
  for (let i = 0; i < 12; i++) a = Math.atan(C * w * w * (HOOKS.radius + HOOKS.chain * Math.sin(a)));
  return a;
}
/** The chairs swing out a little after the crown is that fast. */
const LATE = 0.4;
/** How far the chairs hang out at `k`, in turns. */
export function outAt(k, calm, turns = TURNS) {
  if (k <= 0) return 0;
  return hangAt(fullAt(calm, turns) * speedAt(Math.min(1, k) * SECONDS - LATE)) / TAU;
}
/** How far the chairs trail behind their hooks at `k`, in turns: 7 degrees at full speed, more while speeding up. */
export function trailAt(k, calm) {
  if (k <= 0 || calm) return 0;
  const sec = Math.min(1, k) * SECONDS - LATE;
  const gaining = (speedAt(sec + 0.05) - speedAt(sec - 0.05)) * 10;
  return (7 * speedAt(sec) ** 2 + 12 * gaining) / 360;
}

/* ------------------------------------------------------------------ the chairs and their riders */

/** Where chair `i` hangs round the ride at `k`, in turns as `onRing` takes them. */
export const chairAt = (i, k, calm, turns = TURNS) => turn01(FIRST + i / CHAIRS + turned(k, calm, turns));

/**
 * A point of a chair, [across, down from the hook, ahead], as it hangs out by `out` and trails by `trail` (turns), at
 * the chair `a` round, into `to`: [x, height, y]. The order is that of a part (`RidePart`): roll, pitch, turn.
 */
export function chairPoint(to, a, high, across, down, ahead, out, trail) {
  const roll = -out * TAU;
  const x = across * Math.cos(roll) - down * Math.sin(roll);
  const up = across * Math.sin(roll) + down * Math.cos(roll);
  const pitch = trail * TAU;
  const y = up * Math.cos(pitch) - ahead * Math.sin(pitch);
  const z = up * Math.sin(pitch) + ahead * Math.cos(pitch);
  const turn = (a + 0.25) * TAU;
  to[0] = Math.sin(a * TAU) * HOOKS.radius + x * Math.cos(turn) + z * Math.sin(turn);
  to[1] = high + y;
  to[2] = Math.cos(a * TAU) * HOOKS.radius - x * Math.sin(turn) + z * Math.cos(turn);
  return to;
}

/**
 * Which chair rider `n` takes. The line can wait for nobody: the first ones have to be off early and the last ones
 * come late (./form.js), so nobody may have further to walk than their turn allows. Found by trying every order.
 */
export const CHAIR_OF = Object.freeze([0, 4, 3, 1, 5, 2, 6, 7]);

const point = [0, 0, 0];
const at = [0, 0, 0, 0, 0, 0];
const seatAt = (turns) => (n, k, _round, calm) => {
  const a = chairAt(CHAIR_OF[n], k, calm, turns);
  const out = outAt(k, calm, turns);
  const trail = trailAt(k, calm);
  chairPoint(point, a, HOOKS.height + raise(k), 0, -HOOKS.chain, 0, out, trail);
  at[0] = point[0];
  at[1] = point[2];
  at[2] = point[1];
  at[3] = turn01(a + 0.25);
  at[4] = trail;
  at[5] = -out;
  return at;
};

/* ------------------------------------------------------------------ the way on and off */

/** How far from the middle somebody walks round to their chair: outside every chair that hangs still. */
export const RING = 1.56;

/** A way along corners [x, y, height, hop over the stretch to it], with the look of the walk; on the ring, round. */
function along(legs, last) {
  const lengths = legs.map((leg) => leg.length);
  const length = lengths.reduce((sum, one) => sum + one, 0);
  return {
    length,
    at(u, out) {
      let far = Math.max(0, Math.min(1, u)) * length;
      let i = 0;
      while (i < legs.length - 1 && far > lengths[i]) far -= lengths[i++];
      legs[i].at(lengths[i] ? Math.min(1, far / lengths[i]) : 1, out);
      if (i === legs.length - 1) out[3] = last;
      return out;
    },
  };
}

/** A straight stretch from `a` to `b` ([x, y, height]), with a hop of `hop` on the way. */
function line(a, b, hop = 0) {
  return {
    length: Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
    at(u, out) {
      for (let c = 0; c < 3; c++) out[c] = a[c] + (b[c] - a[c]) * u;
      out[2] += Math.sin(u * Math.PI) * hop;
      out[3] = angleOf(b[0] - a[0], b[1] - a[1]);
      return out;
    },
  };
}

/** Along the ring from `from` turns round, `d` turns, the sign says which way. */
function round(from, d) {
  return {
    length: Math.abs(d) * TAU * RING,
    at(u, out) {
      const a = from + d * u;
      out[0] = Math.sin(a * TAU) * RING;
      out[1] = Math.cos(a * TAU) * RING;
      out[2] = 0;
      out[3] = turn01(a + (d > 0 ? 0.25 : -0.25));
      return out;
    },
  };
}

/**
 * From the gate to the ring, round it the shorter way, straight in between two chairs, and up backwards onto the
 * seat: the way out is the same, walked from the seat (./form.js).
 * @type {import('./form.js').WayTo}
 */
function path(side, to) {
  const lot = lotOf(spec);
  const gate = side === 'in' ? lot.door : lot.exit;
  const chair = angleOf(to[0], to[1]);
  // The gap before the chair: half way to the next one.
  const gap = chair + 0.5 / CHAIRS;
  const from = angleOf(gate[0], gate[1]);
  const d = turn01(gap - from + 0.5) - 0.5;
  const ring = (a, r) => [Math.sin(a * TAU) * r, Math.cos(a * TAU) * r, 0];
  return along([
    line([gate[0], gate[1], 0], ring(from, RING)),
    round(from, d),
    line(ring(gap, RING), ring(gap, HOOKS.radius)),
    line(ring(gap, HOOKS.radius), [to[0], to[1], to[2]], 0.1),
  ], to[3]);
}

/* ------------------------------------------------------------------ the parts that move */

const list = partList(2 + CHAIRS);

const partsAt = (turns) => (k, _round, calm) => {
  const high = HOOKS.height + raise(k);
  const out = outAt(k, calm, turns);
  const trail = trailAt(k, calm);
  livePart(list[0], 'chair-swing-crown', 0, 0, high, turn01(turned(k, calm, turns)));
  for (let i = 0; i < CHAIRS; i++) {
    const a = chairAt(i, k, calm, turns);
    const model = i % 2 ? 'chair-swing-chair' : 'chair-swing-chair-blue';
    // The bar is down while it goes.
    const shape = k > 0 && k < 1 ? 'e' : 'open';
    livePart(list[1 + i], model, Math.sin(a * TAU) * HOOKS.radius, Math.cos(a * TAU) * HOOKS.radius, high, turn01(a + 0.25), trail, -out, shape);
  }
  friendPart(list[1 + CHAIRS], lotOf(spec), k, calm);
  return list;
};

const showAt = (turns) => rideShow({
  kind: 'chair-swing',
  speed: (k) => speedOf(k, UP / SECONDS, (SECONDS - DOWN[0]) / SECONDS),
  parts: partsAt(turns),
  seat: seatAt(turns),
  on: (n) => 1 + CHAIR_OF[n],
  way: { spec, path },
});

export default { ...showAt(TURNS), ridden: showAt(RIDDEN_TURNS) };
