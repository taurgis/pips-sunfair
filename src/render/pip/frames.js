/**
 * @file Which picture shows Pip at one moment, and where the pole of his flag starts on him. The names are those of
 * art/models/pip.js. Nothing here reads a clock: the time is given.
 */
/** The way that a `Whereabouts.turn` looks to: +x, +y, -x, -y. */
const quarterOf = (turn) => Math.round(turn * 4) & 3;

/** A round of his walk, in tiles, and its pictures (art/models/pip/poses.js). */
export const STRIDE = 0.5;
export const STEPS = 12;
/** Where he sits while a day says nothing of him: beside the avenue, just inside the gate. */
export const SPOT = Object.freeze({ x: 30.75, y: 58.25 });
/** From here down the map he is at the gate. */
export const GATE = 58;
/** Before this tick the park is not open yet: he waves to the child from the gate now and then. */
const OPENS = 2;
/** The pictures of each posture, for one way. Waving looks at the child, whatever the way. `half`, `low`: walking low. */
export const COUNTS = Object.freeze({ walk: STEPS, sit: 1, blink: 1, point: 1, wave: 5, bin: 5, half: 6, low: STEPS });
/** How tall he is in each, ears and all, in tiles (art/models/pip.js; a test measures it). */
export const TALL = Object.freeze({ walk: 1.29, sit: 1.42, blink: 1.42, point: 1.41, wave: 1.45, bin: 1.44, half: 1.19, low: 1.07 });
/** Where the pole of his flag starts in each: so far ahead of where the day has him, and so high. */
const SEATED = Object.freeze([0.01, 0.36]);
export const PIVOT = Object.freeze({
  walk: [-0.05, 0.53], half: [-0.09, 0.46], low: [-0.12, 0.39], sit: SEATED, blink: SEATED, point: SEATED, wave: SEATED, bin: [0.02, 0.52],
});
/** Room that he leaves between his ears and a rail. */
const ROOM = 0.03;

/** Before the park opens: so long a wave, so often, in seconds. */
const WAVE = 2.4;
const EVERY = 8;
const BLINK = 0.14;
const BLINKS = 3.7;
/** Under this zoom he is a few pixels, and the large flag stands in for the small one. */
export const FAR = 0.36;
/** A paw goes out and back: these pictures, one after the other. */
const SWING = [0, 1, 2, 3, 4, 3, 2, 1];
/**
 * At a bin, over and over, one paper after the other: the paper up, his nose going down, in it, coming up without it,
 * pleased. A round in ticks, so that he stops with the sun, and where in it each picture begins.
 */
const ROUND = 6;
const BIN = [0, 0.3, 0.38, 0.65, 0.73];

/** @typedef {{ kind: keyof typeof COUNTS, way: number, n: number }} Pose */

/** The name of his picture for one pose. @param {keyof typeof COUNTS} kind @param {number} way @param {number} n */
export function nameOf(kind, way, n) {
  if (kind === 'wave') return `wave.${n}`;
  return COUNTS[kind] > 1 ? `${kind}.${way}.${n}` : `${kind}.${way}`;
}

/** The step of his walk after so many tiles, of `count` pictures to a round. */
const stepOf = (far, count) => Math.round((far / STRIDE) * count) % count;

/**
 * Under a rail he walks low, or stands so: he neither sits nor rears there. `near`: the lowest underside of a rail that
 * is over him now or nearly, `wide`: that he comes to or left a moment longer ago; without a rail both are far up.
 */
function duck(at, near, wide, out) {
  const deep = near < TALL.walk + ROOM ? 'low' : wide < TALL.walk + ROOM && 'half';
  if (!deep && near >= TALL[out.kind] + ROOM) return;
  out.kind = deep || 'walk';
  out.n = stepOf(at.far, COUNTS[out.kind]);
}

/** The way from (x, y) that looks most to the place. */
function towards(x, y, place) {
  const dx = place.x - x;
  const dy = place.y - y;
  if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? 0 : 2;
  return dy >= 0 ? 1 : 3;
}

/**
 * @param {{ x: number, y: number, turn: number, doing: string, far: number }} at where he is
 * @param {{ t: number, seconds: number, calm: boolean, moving: boolean, ghost: { x: number, y: number }|null,
 * greet?: boolean, near?: number, wide?: number, beside?: number }} now `t`: the moment of the day; `seconds`: of the screen. `ghost`:
 * what is being put down, at which he points. `greet`: he waves without stopping. `near`, `wide`: the rails over him, `beside`: those at his sides (under.js)
 * @param {Pose} out filled and given back
 */
export function pose(at, now, out) {
  const { t, seconds, calm, moving, ghost } = now;
  out.way = quarterOf(at.turn);
  out.n = 0;
  // Held up on the way he stops in the middle of a step, as a fox does.
  if (moving || (at.doing === 'walk' && !ghost)) {
    out.kind = 'walk';
    out.n = stepOf(at.far, STEPS);
  } else if (at.doing === 'bin') {
    out.kind = 'bin';
    while (out.n < BIN.length - 1 && (t % ROUND) / ROUND >= BIN[out.n + 1]) out.n += 1;
  } else if (ghost) {
    out.kind = 'point';
    out.way = towards(at.x, at.y, ghost);
  } else if (now.greet || at.doing === 'wave' || (t < OPENS && seconds % EVERY < WAVE)) {
    out.kind = 'wave';
    out.n = calm ? 2 : SWING[Math.floor(seconds * 10) % SWING.length];
  } else {
    // At the gate he looks down the way in, towards who comes and towards the child.
    if (at.y >= GATE) out.way = 1;
    // With his back to the child nobody sees him blink, and there is no picture of it.
    out.kind = out.way < 2 && seconds % BLINKS < BLINK ? 'blink' : 'sit';
  }
  // With a rail low at his side he stays on his four paws: he does not duck for what is beside him.
  if (out.kind !== 'walk' && (now.beside ?? Infinity) < TALL[out.kind] + ROOM) {
    out.kind = 'walk';
    out.n = stepOf(at.far, STEPS);
  }
  duck(at, now.near ?? Infinity, now.wide ?? Infinity, out);
  return out;
}
