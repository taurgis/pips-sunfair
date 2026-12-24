/**
 * @file The owl on the screen: at dusk she comes gliding into the oldest tree and sits half among its leaves. She turns
 * her head far round after whoever passes, blinks slowly, and late in the evening glides off without a sound.
 */
import { N } from '../../shared/iso.js';
import { HOW } from '../gl/sprite-shaders.js';
import { TAU, createPartList, ease, onBody } from './place.js';
import { owlOf } from './when.js';

/** Where in the crown of each tree she sits: how high, and how far out towards the child, in tiles. */
const SEAT = { tree: [1.52, 0.32], tree2: [1.93, 0.32], stonepine: [2.12, 0.32], willow: [1.66, 0.36], spruce: [1.38, 0.32] };
/** Ticks of the flight, and where it comes from: across the ground and above the crown. */
const FLIGHT = 16;
const FAR = [-2.6, 0.9];
const HIGH = 2.1;
/** She looks where the child looks from. */
const FACING = 0.125;
/** When she leaves, late in the evening. */
export const LEAVES = 1176;
/** So near a visitor must pass for her to look, how often she picks one anew, in ticks, and how far round she turns. */
const NEAR = 5;
const EVERY = 4;
const MOST = 0.25;
/** Where she looks when nobody passes, one after the other, in turns from ahead; a few seconds each. */
const LOOKS = [0, 0, 0.24, 0.24, 0, -0.3, -0.3, 0, 0.13, 0];

/** How her head is turned at `seconds`: it goes quickly and then stays. */
function looking(seconds) {
  const at = seconds / 1.8;
  const i = Math.floor(at);
  const from = LOOKS[((i % LOOKS.length) + LOOKS.length) % LOOKS.length];
  const to = LOOKS[(((i + 1) % LOOKS.length) + LOOKS.length) % LOOKS.length];
  return from + (to - from) * ease((at - i - 0.7) / 0.3);
}

/**
 * How far her head is turned after whoever passes nearest, in turns from ahead, or null. Worked out from the tick alone,
 * so that with the sun back she looks after the same one.
 */
function follower() {
  const spot = /** @type {import('../../contracts.js').Whereabouts} */ ({});
  const known = new Map();
  let of = null;
  const at = (plan, i, x, y) => {
    let turn = known.get(i);
    if (turn !== undefined) return turn;
    let best = NEAR * NEAR;
    turn = null;
    for (let n = 0; n < plan.count; n++) {
      if (!plan.where(n, i * EVERY, spot) || spot.doing === 'ride' || spot.doing === 'train') continue;
      const far = (spot.x - x) * (spot.x - x) + (spot.y - y) * (spot.y - y);
      if (far >= best) continue;
      best = far;
      const round = Math.atan2(spot.x - x, spot.y - y) / TAU - FACING;
      turn = Math.max(-MOST, Math.min(MOST, round - Math.round(round)));
    }
    known.set(i, turn);
    return turn;
  };
  return (plan, t, x, y) => {
    if (of !== plan) known.clear();
    of = plan;
    const i = Math.floor(t / EVERY);
    const now = at(plan, i, x, y);
    const before = at(plan, i - 1, x, y);
    if (now === null) return null;
    /* Quickly round, and then she stares. */
    return (before ?? 0) + (now - (before ?? 0)) * ease((t / EVERY - i) / 0.35);
  };
}

/** Her parts at `at`, `flying` from 0 (sitting) to 1 (level in the air), her wings lifted by `flap` turns. */
function owl(parts, at, heading, flying, flap, seconds, turned, calm) {
  const body = onBody(parts, 'secret-owl', 'e', at, heading, 0, 0, 0);
  body.pitch = flying * 0.2;
  const lean = body.pitch * TAU;
  const neck = 0.27;
  /* A slow blink: the lids come down and stay a moment. */
  const shut = !calm && flying === 0 && (seconds % 5.2) < 0.6;
  const head = onBody(parts, 'secret-owl-head', shut ? 'shut' : 'e', at, heading,
    0, neck * Math.sin(lean), neck * Math.cos(lean) - (flying === 0 && !calm ? Math.max(0, Math.sin(seconds * 0.9)) * 0.008 : 0));
  head.on = 0;
  /* In the air she looks where she goes. */
  head.turn = heading + (flying > 0 ? 0 : turned);
  head.pitch = flying * 0.03;
  if (flying <= 0) return;
  for (const side of [1, -1]) {
    const wing = onBody(parts, 'secret-owl-wing', side > 0 ? 'r' : 'l', at, heading,
      side * 0.07, 0.19 * Math.sin(lean), 0.19 * Math.cos(lean));
    /* Broad wings lifted and pressed down, slowly and without a sound. */
    wing.roll = -side * flap;
    wing.on = 0;
  }
}

/** @param {import('../../contracts.js').Painter} painter */
export function createOwl(painter) {
  const parts = createPartList();
  const at = { x: 0, y: 0, height: 0 };
  const after = follower();
  return {
    /** @returns {boolean} whether she is there */
    put(park, plan, t, seconds, calm, how) {
      const found = owlOf(park, plan.input.day);
      if (!found || t < found.from || t > LEAVES + FLIGHT) return false;
      const { tree, from } = found;
      const [high, out] = SEAT[tree.kind];
      const perch = { x: (tree.tile % N) + 0.5 + out, y: Math.floor(tree.tile / N) + 0.5 + out, height: high };
      const leaving = t > LEAVES;
      /* 0 far off and high, 1 in her seat. She goes the way she came, and on. */
      const k = calm ? 1 : Math.min(1, (leaving ? LEAVES + FLIGHT - t : t - from) / FLIGHT);
      /* Down in a long glide and, at the end, a small swoop up into the crown. */
      const left = 1 - ease(k);
      at.x = perch.x + FAR[0] * left;
      at.y = perch.y + FAR[1] * left;
      at.height = perch.height + HIGH * left * left - Math.sin(Math.PI * Math.min(1, Math.max(0, (k - 0.6) / 0.4))) * 0.22;
      const flying = k >= 1 ? 0 : k < 0.82 ? 1 : 1 - ease((k - 0.82) / 0.18);
      const course = Math.atan2(-FAR[0], -FAR[1]) / TAU + (leaving ? 0.5 : 0);
      /* Flapping at the start and to stop; in between she glides. */
      const flap = k < 0.3 || k > 0.75 ? Math.sin(t * 1.5) * 0.11 : 0.015;
      /* Half of the time she looks straight at the child, then her head goes round after somebody. */
      const away = ease(((t % 20) - 10) / 1.5) - ease(((t % 20) - 18.5) / 1.5);
      const turned = flying > 0 || calm || away === 0 ? 0 : (after(plan, t, perch.x, perch.y) ?? looking(seconds)) * away;
      parts.start(at.x, at.y);
      owl(parts, at, flying > 0 ? course + (FACING - course) * (1 - flying) : FACING, flying, k > 0.9 ? 0.13 : flap, seconds, turned, calm);
      /* Nothing about her glows but her eyes. */
      painter.live?.(parts.x, parts.y, how | HOW.unlit, 0, parts.list, parts.count);
      return true;
    },
  };
}
