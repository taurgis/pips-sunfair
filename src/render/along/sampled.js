/**
 * @file Where the eyes are on a way that is known before it begins: asked once at even steps, and the turning of the
 * head made soft over all of it, so that the picture never turns faster than `TURN` a second. Pure.
 */
import { limit, smooth, TURN } from './seat.js';

/** Samples a second. */
const RATE = 20;
/** Seconds over which a turn of the head is spread. */
const SOFT = 1.2;
const TAU = Math.PI * 2;

/**
 * @typedef {{ x: number, h: number, y: number, yaw: number, pitch: number }} Look where the eyes are at a second of the
 * way and where they would like to look, in radians
 */

/**
 * @param {number} seconds of the whole way
 * @param {(sec: number, into: Look) => Look} at
 * @param {{ soft?: number, turn?: number }} [made] seconds over which a turn is spread, and radians a second at most
 * for a way on which the head only turns round and never tips
 */
export function sampled(seconds, at, made) {
  const steps = sampledSteps(seconds, at, made);
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
}

/**
 * The same in steps, for a way that is worked out while the screen goes on. The parameters are those of `sampled`.
 * @yields between two stretches of the way
 */
export function* sampledSteps(seconds, at, { soft = SOFT, turn = TURN * 0.85 } = {}) {
  const count = Math.ceil(seconds * RATE) + 1;
  const [x, h, y, yaw, pitch] = Array.from({ length: 5 }, () => new Float64Array(count));
  const look = { x: 0, h: 0, y: 0, yaw: 0, pitch: 0 };
  for (let i = 0; i < count; i++) {
    at(Math.min(seconds, i / RATE), look);
    x[i] = look.x;
    h[i] = look.h;
    y[i] = look.y;
    yaw[i] = i ? look.yaw + Math.round((yaw[i - 1] - look.yaw) / TAU) * TAU : look.yaw;
    pitch[i] = look.pitch;
    if (i % 8 === 7) yield;
  }
  // The turn round and the tip up and down happen at once: together they stay under the limit.
  const turned = limit(smooth(yaw, soft, RATE), turn / RATE);
  const tipped = limit(smooth(pitch, soft, RATE), (TURN * 0.45) / RATE);

  const read = (list, sec) => {
    const at = Math.max(0, Math.min(count - 1, sec * RATE));
    const i = Math.max(0, Math.min(count - 2, Math.floor(at)));
    return list[i] + (list[i + 1] - list[i]) * (at - i);
  };
  return {
    seconds,
    /** @param {number} sec @param {Look} out */
    eye(sec, out) {
      out.x = read(x, sec);
      out.h = read(h, sec);
      out.y = read(y, sec);
      out.yaw = read(turned, sec);
      out.pitch = read(tipped, sec);
      return out;
    },
  };
}
