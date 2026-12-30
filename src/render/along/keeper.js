/**
 * @file How a friend who works a ride moves in 3D, and the mole at the Moon ferry: they shift their weight, look at who
 * comes by, and wave as the ride sets off. Stiff pieces of the shape (art/models/friends/booth.js, ferry-mole.js), each a
 * matrix from the shape to the park.
 */
import { about, after } from './figure.js';

/** The pieces by their part number; the body is 0. */
export const ARM = 1;
export const HEAD = 2;
export const LANTERN = 3;
export const KEEPER_PIECES = 4;

/**
 * The joints of a shape, [to the side, height, ahead]: the shoulder of the arm that waves, the neck and the feet; and the
 * hand with the arm hanging down, for what hangs from it. The arm in radians: `rest` forward with nothing to wave at; `up`
 * from hanging down while it waves, `wag` to and fro. `scale` of the shape in the park, and how far it is `turn`ed there.
 * @typedef {{ shoulder: number[], neck: number[], feet: number[], hand: number[], rest: number, up: number, wag: number,
 *   scale: number, turn: number }} Keeper
 */

/** @type {Record<string, Readonly<Keeper>>} */
export const KEEPERS = {
  'booth-friend': {
    shoulder: [0.092, 0.354, 0.012], neck: [0, 0.36, -0.016], feet: [0, 0.14, -0.014], hand: [0.104, 0.214, 0.042],
    rest: 1.08, up: 2.15, wag: 0.3, scale: 1, turn: 0,
  },
  'ferry-mole': {
    shoulder: [0.092, 0.214, 0.026], neck: [0, 0.22, -0.002], feet: [0, 0, 0], hand: [0.104, 0.074, 0.056],
    rest: 0.95, up: 2.1, wag: 0.16, scale: 1.3, turn: 0.125,
  },
};
/** Waves in a second. */
const BEAT = 1.5;
/** So near is who they look at, in tiles, and so far they turn their head, to the side and up or down. */
const SEES = 5;
const ASIDE = 1.05;
const TIP = 0.3;
/** To the side of the arm they turn it less, and not at all while the arm goes up: that is where the arm is. */
const TO_ARM = 0.5;

const TAU = Math.PI * 2;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const soft = (u) => u * u * (3 - 2 * u);
const matrix = () => new Float32Array(12);

/** @returns what each friend who works a ride was doing, by where they stand */
export function createKeepers() {
  const known = new Map();
  const base = matrix(), body = matrix(), piece = matrix(), made = matrix();

  return {
    /**
     * The matrices of the pieces of `model`, who stands at x, h, y and looks to `turn` (in turns).
     * @param {string} model @param {{ x: number, h: number, y: number, turn: number }} at @param {boolean} waving
     * @param {{ x: number, h: number, y: number }} eye who rides by
     * @param {number} now seconds of the screen @param {boolean} calm the arm stays up without waving, and nothing sways
     */
    pose(model, at, waving, eye, now, calm) {
      const { shoulder, neck, feet, hand, rest, up, wag, scale, turn } = KEEPERS[model];
      const key = `${at.x.toFixed(1)},${at.y.toFixed(1)}`;
      let one = known.get(key);
      if (!one) known.set(key, (one = { up: waving ? 1 : 0, aside: 0, tip: 0, last: now, poses: new Float32Array(KEEPER_PIECES * 12) }));
      const step = clamp(now - one.last, 0, 0.1);
      one.last = now;
      one.up = clamp(one.up + (waving ? step : -step) * 2, 0, 1);

      const dx = eye.x - at.x, dy = eye.y - at.y, far = Math.hypot(dx, dy);
      const facing = (at.turn + turn) * TAU;
      const way = Math.atan2(dx, dy) - facing;
      const aside = Math.atan2(Math.sin(way), Math.cos(way));
      // Who is behind them is not looked at: a head does not go round.
      const seen = far < SEES && Math.abs(aside) < 2.2;
      const follow = calm ? 1 : 1 - Math.exp(-step * 5);
      one.aside += ((seen ? clamp(aside, -ASIDE, TO_ARM) : 0) - one.aside) * follow;
      one.tip += ((seen ? clamp(Math.atan2(at.h + (neck[1] + 0.1) * scale - eye.h, far), -TIP, TIP) : 0) - one.tip) * follow;

      const own = at.x * 1.7 + at.y;
      const sway = calm ? 0 : Math.sin(now * 1.3 + own);
      const high = soft(one.up);
      const { poses } = one;
      about([0, 0, 0], facing, 0, 0, base, scale, [at.x, at.h, at.y]);
      after(base, about(feet, 0, 0.012 * (calm ? 0 : Math.sin(now * 0.9 + own)), 0.022 * sway, piece), body);
      poses.set(body, 0);
      const wave = calm ? 0 : wag * Math.sin(now * BEAT * TAU);
      // Up before the body until it is past the post of the booth, then out; the head leans away from it.
      const out = soft(clamp((one.up - 0.4) / 0.5, 0, 1)) * (Math.PI - up - wave);
      const lean = 0.3 * Math.sin(Math.PI * clamp((one.up - 0.3) / 0.7, 0, 1));
      after(body, about(shoulder, 0, -(rest + (Math.PI - rest) * high), out, piece), made);
      poses.set(made, ARM * 12);
      // What hangs from the hand stays upright.
      for (let r = 0; r < 3; r++) {
        const held = made[r * 4] * hand[0] + made[r * 4 + 1] * hand[1] + made[r * 4 + 2] * hand[2] + made[r * 4 + 3];
        for (let c = 0; c < 3; c++) poses[LANTERN * 12 + r * 4 + c] = base[r * 4 + c];
        poses[LANTERN * 12 + r * 4 + 3] = held - (base[r * 4] * hand[0] + base[r * 4 + 1] * hand[1] + base[r * 4 + 2] * hand[2]);
      }
      const side = one.aside * (one.aside > 0 ? 1 - Math.min(1, one.up * 4) : 1);
      const tip = one.tip * (one.tip > 0 ? 1 - 2 * one.aside : 1);
      poses.set(after(body, about(neck, side, tip, 0.09 * high + lean - 0.03 * sway, piece), made), HEAD * 12);
      return poses;
    },
  };
}
