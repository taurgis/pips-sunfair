/**
 * @file What of a railway moves beside the train itself: the arms and lamps of its crossings and the clouds of steam.
 * All of it follows from the tick, so the sun can be dragged either way.
 */
import { AFTER, ARMS, trainAt } from '../../core/train/index.js';
import { WHISTLE } from './parts.js';
import { RAIL, place, turnOf, unitAt } from './way.js';

/** Ticks in which an arm goes down, and in which it goes up again. */
const SWING = 1.2;
const UP = 0.6;
/** The arm turns about a point so high, and stands so far up when open, in turns. */
const PIVOT = 0.42;
const UPRIGHT = 0.23;
/** Ticks a cloud of steam lasts, and between two of them while the train drives. */
const LIFE = 4;
const EVERY = 1.3;
/** The mouth of the spout, ahead of the middle of the kettle and above the rails. */
const SPOUT = [0.82, 1.1];

const soft = (k) => {
  const c = Math.max(0, Math.min(1, k));
  return c * c * (3 - 2 * c);
};

/**
 * How far the arms of a crossing are down at tick t: 0 up, 1 across the path. `times`: when the train is on it.
 * They stay down a while behind the last basket and are up AFTER ticks after it: from then on somebody may step there.
 */
export function shutAt(times, t) {
  let shut = 0;
  for (const [enter, leave] of times) {
    const from = enter - ARMS;
    const open = leave + AFTER;
    if (t > from && t < open) shut = Math.max(shut, Math.min(soft((t - from) / SWING), soft((open - t) / UP)));
  }
  return shut;
}

/** The posts and arms of the barriers at tick t. Their lamps blink while an arm is on its way or down. */
export function addGates(parts, gates, times, t, seconds, calm) {
  for (const gate of gates) {
    const shut = shutAt(times[gate.crossing], t);
    const lit = shut > 0 && (calm || Math.floor(seconds * 2.5) % 2 === 0);
    parts.add('train-post', lit ? 'on' : 'off', gate.x, gate.y, 0, turnOf(gate.dx, gate.dy));
    const tiles = String(Math.max(1, Math.min(3, Math.round(gate.long * 2))));
    const arm = parts.add('train-arm', tiles, gate.x, gate.y, PIVOT, turnOf(gate.dx, gate.dy));
    arm.pitch = -UPRIGHT * (1 - shut);
  }
}

const THEN = {};
const UNIT = { x: 0, y: 0, dx: 1, dy: 0, s: 0 };
const PIN = { x: 0, y: 0 };

/** A cloud `age` ticks after it left the spout of a train whose front was then at `head`: it rises and fades. */
function puff(parts, rails, head, age, seed, size) {
  unitAt(rails.line, head, 0, UNIT);
  place(UNIT, Math.sin(seed * 2.4) * 0.05 * age, SPOUT[0], PIN);
  // It grows, and at the end of its life it is small again.
  const grown = Math.min(2, Math.floor(age * 1.4) + size);
  const frame = age > LIFE - 0.8 ? '0' : String(grown);
  parts.add('train-puff', frame, PIN.x, PIN.y, RAIL + SPOUT[1] + age * 0.16, 0);
}

/** One cloud that left the spout at tick `born`, as it is at tick t: it stays where it came out. */
function cloud(parts, rails, day, born, t, seed, size) {
  if (born < day.from || born > t || t - born >= LIFE) return;
  const at = trainAt(rails, day, born, THEN);
  if (at) puff(parts, rails, at.head, t - born, seed, size);
}

/**
 * The steam of a lap of honour at tick t of it: puffs as it goes, and a big one as it whistles before it pulls away.
 * `headAt(tick)`: where its front was at that tick of the lap.
 */
export function addLapSteam(parts, rails, headAt, t, calm) {
  const every = calm ? EVERY * 2 : EVERY / 1.5;
  for (let n = Math.max(0, Math.floor((t - LIFE) / every) + 1); n * every <= t; n++) {
    if (t - n * every < LIFE) puff(parts, rails, headAt(n * every), t - n * every, n, 0);
  }
  if (t >= -1 && t < LIFE - 1) puff(parts, rails, headAt(0), t + 1, 1, 2);
}

/**
 * The steam of a train at tick t: puffs as it drives, fewer as it stands, and a big one with every whistle before a
 * crossing. `calm`: half of the puffs.
 */
export function addSteam(parts, rails, day, times, t, calm) {
  const every = calm ? EVERY * 2 : EVERY;
  for (let n = Math.floor((t - LIFE) / every) + 1; n * every <= t; n++) {
    const born = n * every;
    const at = born >= day.from ? trainAt(rails, day, born, THEN) : null;
    if (at && (at.stop < 0 || n % 2 === 0)) cloud(parts, rails, day, born, t, n, 0);
  }
  for (const list of times) {
    for (const [enter] of list) {
      const whistle = enter - WHISTLE;
      if (t >= whistle && t < whistle + LIFE) {
        cloud(parts, rails, day, whistle, t, 1, 2);
        if (!calm) cloud(parts, rails, day, whistle + 0.5, t, 3, 1);
      }
    }
  }
}
