/**
 * @file Which pictures show Pip at one moment: his own, and that of his flag, which is drawn at the same spot. The names
 * are those of art/models/pip.js. Nothing here reads a clock: the time is given.
 */
/** The way that a `Whereabouts.turn` looks to: +x, +y, -x, -y. */
const quarterOf = (turn) => Math.round(turn * 4) & 3;

/** A round of his walk, in tiles, and its pictures (art/models/pip/poses.js). */
export const STRIDE = 0.56;
export const STEPS = 14;
/** Where he sits while a day says nothing of him: beside the avenue, just inside the gate. */
export const SPOT = Object.freeze({ x: 30.75, y: 60.25 });
/** From here down the map he is at the gate. */
const GATE = 58;
/** Before this tick the park is not open yet: he waves to the child from the gate now and then. */
const OPENS = 2;
/** The pictures of each posture, for one way. Waving looks at the child, whatever the way. */
export const COUNTS = Object.freeze({ walk: STEPS, sit: 1, blink: 1, point: 1, wave: 5, build: 2, bin: 5 });

/** Before the park opens: so long a wave, so often, in seconds. */
const WAVE = 2.4;
const EVERY = 8;
const BLINK = 0.14;
const BLINKS = 3.7;
/** A paw goes out and back: these pictures, one after the other. */
const SWING = [0, 1, 2, 3, 4, 3, 2, 1];
/**
 * At a bin, over and over, one paper after the other: the paper up, his nose going down, in it, coming up without it,
 * pleased. A round in ticks, so that he stops with the sun, and where in it each picture begins.
 */
const ROUND = 6;
const BIN = [0, 0.3, 0.38, 0.65, 0.73];

/** @typedef {{ kind: keyof typeof COUNTS, way: number, n: number }} Pose */

/**
 * The names of his picture and of the flag's for one pose.
 * @param {keyof typeof COUNTS} kind @param {number} way @param {number} n @returns {[string, string]}
 */
export function namesOf(kind, way, n) {
  if (kind === 'wave') return [`wave.${n}`, 'flag.wave'];
  const on = { walk: 'up', build: 'rear', bin: 'rear' }[kind] ?? 'sit';
  return [COUNTS[kind] > 1 ? `${kind}.${way}.${n}` : `${kind}.${way}`, `flag.${on}.${way}`];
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
 * @param {{ t: number, seconds: number, calm: boolean, moving: boolean, ghost: { x: number, y: number }|null }} now
 * `t`: the moment of the day; `seconds`: of the screen. `ghost`: what is being put down, at which he points
 * @param {Pose} out filled and given back
 */
export function pose(at, now, out) {
  const { t, seconds, calm, moving, ghost } = now;
  out.way = quarterOf(at.turn);
  out.n = 0;
  // Held up on the way he stops in the middle of a step, as a fox does.
  if (moving || (at.doing === 'walk' && !ghost)) {
    out.kind = 'walk';
    out.n = Math.round((at.far / STRIDE) * STEPS) % STEPS;
  } else if (at.doing === 'bin') {
    out.kind = 'bin';
    while (out.n < BIN.length - 1 && (t % ROUND) / ROUND >= BIN[out.n + 1]) out.n += 1;
  } else if (at.doing === 'build') {
    out.kind = 'build';
    out.n = Math.floor(seconds * (calm ? 3 : 7)) % COUNTS.build;
  } else if (ghost) {
    out.kind = 'point';
    out.way = towards(at.x, at.y, ghost);
  } else if (at.doing === 'wave' || (t < OPENS && seconds % EVERY < WAVE)) {
    out.kind = 'wave';
    out.n = calm ? 2 : SWING[Math.floor(seconds * 10) % SWING.length];
  } else {
    // At the gate he looks down the way in, towards who comes and towards the child.
    if (at.y >= GATE) out.way = 1;
    // With his back to the child nobody sees him blink, and there is no picture of it.
    out.kind = out.way < 2 && seconds % BLINKS < BLINK ? 'blink' : 'sit';
  }
  return out;
}
