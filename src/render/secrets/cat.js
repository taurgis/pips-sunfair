/**
 * @file The cat on the screen. She sleeps curled on the roof of a stall that has stood a while. Every so often she
 * wakes: opens her eyes, yawns, arches her back, stretches with her front low, and curls up again. A tap turns one ear
 * and opens one eye, and she stays where she is.
 */
import { N } from '../../shared/iso.js';
import { TAU, createPartList, ease, onBody } from './place.js';
import { catOf } from './when.js';

/** Where she lies on each roof of a stall that looks south: from the middle of its tile, the way she looks, and how high. */
const BED = {
  toilet: { x: 0.08, y: -0.2, heading: 0.25, high: () => 1.675 },
  /* On the slope of the round canopy, along it, on the side that the child sees; its cone turns above her. */
  icecream: { x: 0.25, y: 0.25, heading: 0.375, high: (dx, dy) => 1.49 - 0.54 * Math.min(0.56, Math.hypot(dx, dy)) },
};

/**
 * Her postures. For the two halves of her and her head: [across, ahead, up, pitch]; `legs`: how long they show, from
 * 0 lying to 1 standing; `tail`: where it starts, how high it stands and how far it curls round her.
 */
/** @typedef {{ front: number[], back: number[], head: number[], legs: number, tail: number[] }} Pose */

const LIE = { front: [0, 0.055, 0, 0], back: [0, -0.06, 0, 0], head: [0.03, 0.11, 0.035, 0.07], legs: 0, tail: [0, 1] };
const LOOK = { front: [0, 0.058, 0.012, -0.03], back: [0, -0.06, 0, 0], head: [0, 0.1, 0.1, 0], legs: 0, tail: [0, 0.9] };
const ARCH = { front: [0, 0.05, 0.085, 0.07], back: [0, -0.055, 0.085, -0.07], head: [0, 0.11, 0.07, 0.04], legs: 1, tail: [0.22, 0.1] };
const BOW = { front: [0, 0.085, 0.004, 0.06], back: [0, -0.045, 0.088, 0.1], head: [0, 0.165, 0.04, -0.03], legs: 1, tail: [0.24, 0] };

/** Her round, in seconds: [until, posture, head]. */
const ROUND = /** @type {[number, Pose, string][]} */ ([[11, LIE, 'shut'], [12.2, LIE, 'peek'], [13.4, LOOK, 'open'], [15, LOOK, 'yawn'], [17.4, ARCH, 'shut'],
  [20, BOW, 'shut'], [21.2, LOOK, 'open'], [23, LIE, 'shut']]);
const TURN = 23;
/** A finger is this wide, in pixels, on each side. */
const ROOM = 32;

const mix = (/** @type {number[]} */ a, /** @type {number[]} */ b, k) => a.map((v, i) => v + (b[i] - v) * k);
/** @param {Pose} a @param {Pose} b @returns {Pose} */
const between = (a, b, k) => ({
  front: mix(a.front, b.front, k), back: mix(a.back, b.back, k), head: mix(a.head, b.head, k),
  legs: a.legs + (b.legs - a.legs) * k, tail: mix(a.tail, b.tail, k),
});

/** Her posture and head at `seconds`; between two postures she moves smoothly. */
function posture(seconds, calm) {
  if (calm) return { pose: LIE, head: 'shut' };
  const at = seconds % TURN;
  const i = ROUND.findIndex(([until]) => at < until);
  const [, to, head] = ROUND[i];
  const [began, from] = ROUND[(i + ROUND.length - 1) % ROUND.length];
  const k = ease((at - (i ? began : 0)) / 0.8);
  const pose = from === to ? to : between(from, to, k);
  return { pose, head };
}

/** @param {import('../../contracts.js').Painter} painter */
export function createCat(painter) {
  const parts = createPartList();
  const at = { x: 0, y: 0, height: 0 };
  /** Seconds at which a finger last touched her, and where she was drawn. */
  let touched = -99;
  let now = 0;
  let bed = /** @type {[number, number, number]|null} */ (null);

  function cat(spot, heading, high, seconds, calm) {
    const { pose, head } = posture(seconds, calm);
    const breath = !calm && pose === LIE ? Math.sin(seconds * 1.6) * 0.004 : 0;
    const add = (model, frame, across, ahead, up, pitch = 0, round = 0) => {
      const sin = Math.sin(heading * TAU);
      const cos = Math.cos(heading * TAU);
      at.height = high(spot.dx + cos * across + sin * ahead, spot.dy - sin * across + cos * ahead);
      const part = onBody(parts, model, frame, at, heading, across, ahead, up);
      part.pitch = pitch;
      part.turn = heading + round;
      return part;
    };
    for (const [model, place] of /** @type {const} */ ([['secret-cat-back', pose.back], ['secret-cat-front', pose.front]])) {
      const [across, ahead, up, pitch] = place;
      add(model, 'e', across, ahead, up + (model === 'secret-cat-back' ? breath : 0), pitch);
      if (pose.legs > 0.05) for (const side of [1, -1]) add('secret-cat-leg', 'e', side * 0.035, ahead, up - 0.062 + 0.008 * pose.legs);
    }
    const [across, ahead, up, pitch] = pose.head;
    const awake = seconds - touched < 2.6;
    const frame = awake && head === 'shut' && pose === LIE ? (seconds - touched < 0.5 ? 'twitch' : 'peek') : head;
    add('secret-cat-head', frame, across, ahead, up + breath, pitch, pose === LIE ? 0.06 : 0);
    /* The tail: standing, it rises; lying, it curls round her side to her nose. */
    const [raise, curl] = pose.tail;
    let back = pose.back[1] - 0.075;
    let side = 0;
    let height = pose.back[2] + 0.04 * (1 - curl) + 0.016;
    let turn = 0.5;
    for (let i = 0; i < 4; i++) {
      const sin = Math.sin(turn * TAU);
      const cos = Math.cos(turn * TAU);
      const flick = !calm && i === 3 ? Math.sin(seconds * 2.2) * 0.04 : 0;
      add('secret-cat-tail', i === 3 ? 'tip' : 'e', side, back, height, -raise * (0.6 + i * 0.14), turn - 0.5 + 0.5 + flick);
      side += sin * 0.055;
      back += cos * 0.055;
      height += raise * 0.16;
      turn -= curl * 0.14;
    }
  }

  return {
    /** A finger on the screen: it need not aim, but it does not pass through to what is under her. */
    poke(sx, sy) {
      if (!bed) return;
      const [x, y] = painter.toScreen(bed[0], bed[1], bed[2] + 0.08);
      if (Math.hypot(x - sx, y - sy) < ROOM) touched = now;
    },
    /** @returns {boolean} whether there is one */
    put(park, plan, t, seconds, calm, how) {
      now = seconds;
      bed = null;
      const stall = catOf(park, plan.input.day);
      if (!stall || t < stall.opens) return false;
      const lie = BED[stall.kind];
      const x = (stall.tile % N) + 0.5;
      const y = Math.floor(stall.tile / N) + 0.5;
      /* A stall that looks another way has turned in quarter turns, and she with it (docs/turning.md). */
      let [dx, dy] = [lie.x, lie.y];
      for (let n = stall.face ?? 0; n > 0; n--) [dx, dy] = [dy, -dx];
      at.x = x + dx;
      at.y = y + dy;
      parts.start(at.x, at.y);
      cat({ dx, dy }, lie.heading + (stall.face ?? 0) * 0.25, lie.high, seconds, calm);
      bed = [at.x, at.y, lie.high(lie.x, lie.y)];
      painter.live?.(parts.x, parts.y, how, 0, parts.list, parts.count);
      return true;
    },
  };
}
