/**
 * @file What Pip does in the park, as numbers. A **sheet** is one moment of him: where his spine, head, paws and tail
 * are, in the units of his skin, from the floor under his middle (x to his left, y up, z ahead). solve.js turns a
 * sheet into joints and figure.js draws them. The standing and sitting fox are those of Pip's Burrow. He walks as
 * a fox does at this pace: a walk of four beats, hind left, front left, hind right, front right, each paw down for
 * two thirds of the round and coming through folded at the wrist, the tail held up.
 */
import { HIP, restJoints, SHOULDER, WRIST } from './fox/rig.js';

/** @typedef {Record<string, number>} Sheet */

/** Tiles of one unit of his skin: his head is then as large as on the two legs of the older games. */
export const UNIT = 1.76;
/** Tiles of ground in one round of his walk, and the pictures of that round. */
export const STRIDE = 0.5;
export const STEPS = 12;
/** The share of a round that a paw is on the ground, and when each touches it. */
const DOWN = 0.64;
const BEATS = { hL: 0, fL: 0.25, hR: 0.5, fR: 0.75 };

/** So far his body is turned aside as he greets, in radians: the paw shows before him, and his head stays with the child. */
export const TURNED = 1.55;

const SPINE = ['p', 'm', 'c', 'n', 'h'];
const { PI, cos, max, min, sin, pow } = Math;
const frac = (v) => v - Math.floor(v);
const soft = (u) => u * u * (3 - 2 * u);

/** Set the spine: [y, z] for pelvis, middle, chest, neck and head. */
function spine(s, list) {
  list.forEach(([y, z], i) => Object.assign(s, { [`${SPINE[i]}y`]: y, [`${SPINE[i]}z`]: z }));
}

/** One paw: its place, how far the wrist or hock is folded back, and how the paw is tipped. */
function paw(s, name, x, y, z, fold = 0, tip = 0) {
  Object.assign(s, { [`${name}x`]: x, [`${name}y`]: y, [`${name}z`]: z, [`${name}f`]: fold, [`${name}t`]: tip });
}

/** Both paws of a pair, mirrored. */
function pair(s, end, x, y, z, fold = 0, tip = 0) {
  paw(s, `${end}L`, x, y, z, fold, tip);
  paw(s, `${end}R`, -x, y, z, fold, tip);
}

/** The tail: six points from its root, given from the pelvis joint. */
function tail(s, points) {
  points.forEach(([x, y, z], i) => Object.assign(s, { [`t${i}x`]: x, [`t${i}y`]: y, [`t${i}z`]: z }));
}

/** Held up behind him, as a fox at ease does among others: the plume is over their heads and takes no room on the path. */
const TAIL_WALK = [[0, 0.03, -0.04], [0, 0.068, -0.082], [0, 0.122, -0.118], [0, 0.185, -0.14], [0, 0.254, -0.148], [0, 0.33, -0.132]];
/** Round his side to his front paws, as a fox sits. */
const TAIL_SIT = [[0, -0.023, -0.052], [-0.075, -0.046, -0.085], [-0.155, -0.036, -0.035], [-0.182, -0.028, 0.055], [-0.155, -0.046, 0.14],
  [-0.085, -0.06, 0.195]];
/** Behind him on the ground, when he stands up on his hind legs: it holds him up. */
const TAIL_PROP = [[0, -0.01, -0.045], [0, -0.055, -0.092], [0, -0.1, -0.15], [0, -0.128, -0.215], [0, -0.13, -0.285], [0, -0.11, -0.355]];

/** On his four paws, at rest. @returns {Sheet} */
export function standing() {
  const J = restJoints();
  /** @type {Sheet} */
  const s = {};
  for (const [key, name] of [['p', 'pelvis'], ['m', 'mid'], ['c', 'chest'], ['n', 'neck'], ['h', 'head']]) {
    Object.assign(s, { [`${key}x`]: 0, [`${key}y`]: J[name][1], [`${key}z`]: J[name][2] });
  }
  Object.assign(s, {
    // the head's turn: nose down, to his left, rolled to his right
    hp: 0.04, hw: 0, hr: 0,
    shy: SHOULDER[1], shz: SHOULDER[2], hpy: HIP[1], hpz: HIP[2],
    // how far knees and elbows stick out
    knee: 0.15, elbow: 0.1,
    ear: 0, lids: 0, mouth: 0, size: 1, tr: 1,
  });
  pair(s, 'f', J.fpL[0], J.fpL[1], J.fpL[2]);
  pair(s, 'h', J.hpL[0], J.hpL[1], J.hpL[2] + 0.02);
  tail(s, TAIL_WALK);
  return s;
}

/** On his haunches, front legs straight, tail round to one side. @returns {Sheet} */
export function sitting() {
  const s = standing();
  spine(s, [[0.115, -0.14], [0.19, -0.088], [0.28, -0.029], [0.344, -0.003], [0.505, 0.033]]);
  Object.assign(s, { hp: 0, shy: 0, shz: 0.038, hpy: 0, hpz: 0, knee: 0.9, size: 1.085 });
  pair(s, 'f', 0.06, 0.024, 0.045);
  pair(s, 'h', 0.105, 0.024, -0.007, -1.25);
  tail(s, TAIL_SIT);
  return s;
}

/**
 * A paw at `f` of its own round: how far ahead of its place and how far up, how far the wrist or hock is folded back
 * (most as it comes through), how far the heel has peeled off the floor before it lifts, and how far it is put forward
 * to meet the ground.
 */
function beat(f, reach) {
  // On the ground it goes back exactly as fast as he goes on.
  if (f < DOWN) return { along: reach - (f / DOWN) * 2 * reach, up: 0, fold: 0, peel: soft(max(0, f / DOWN - 0.6) / 0.4), out: 0 };
  const u = (f - DOWN) / (1 - DOWN);
  return {
    along: -reach + 2 * reach * soft(u),
    up: pow(sin(PI * u), 0.6),
    fold: pow(sin(PI * pow(u, 0.75)), 1.2),
    peel: 1 - soft(min(1, u / 0.35)),
    out: soft(min(1, max(0, (u - 0.6) / 0.25))) * (1 - soft(min(1, max(0, (u - 0.88) / 0.12)))),
  };
}

/**
 * Hips and chest each rise over the paw that stands and sink between two steps, twice a round: the hips more, the chest
 * a moment after them, and his head stays nearly level. Never above where he stands, so that his legs do not stretch.
 */
function bob(s, k) {
  const over = (at) => cos(4 * PI * (k - at - DOWN / 2)) - 1;
  const hips = over(BEATS.hL);
  const chest = over(BEATS.fL);
  s.py += 0.011 * hips;
  s.my += 0.005 * (hips + chest);
  s.cy += 0.008 * chest;
  s.ny += 0.005 * chest;
  s.hy += 0.0015 * chest;
  // What hangs behind comes later.
  for (let i = 1; i < 6; i++) s[`t${i}y`] += 0.0022 * i * over(BEATS.hL + 0.035 * i);
}

/** Walking, `k` of a round, 0 to 1. @returns {Sheet} */
export function walking(k) {
  const s = standing();
  const reach = (STRIDE * DOWN) / 2 / UNIT;
  bob(s, k);
  // The weight goes over the side that stands.
  const sway = 0.008 * sin(2 * PI * k);
  s.px = sway;
  s.cx = -0.7 * sway;
  s.hy -= 0.012;
  s.hp = 0.08 + 0.03 * sin(4 * PI * k + 0.6);
  for (const [name, at] of Object.entries(BEATS)) {
    const front = name[0] === 'f';
    const side = name[1] === 'L' ? 1 : -1;
    const { along, up, fold, peel, out } = beat(frac(k - at), reach);
    const z = s[`${name}z`] + along;
    // A front paw comes through with its wrist folded right back, a hind paw tips up on its toes.
    if (front) paw(s, name, 0.058 * side, 0.024 + max(0.07 * up, 0.009 * peel), z, 1.5 * fold - 0.12 * out, 0.95 * fold + 0.25 * (peel - out));
    else paw(s, name, 0.062 * side, 0.024 + max(0.038 * up, 0.012 * peel), z, 0.5 * fold + 0.1 * peel, 0.55 * fold + 0.35 * peel - 0.15 * out);
  }
  for (let i = 1; i < 6; i++) s[`t${i}x`] += sin(2 * PI * k - i * 0.55) * 0.007 * i;
  return s;
}

/** Curled low behind him, for slipping under something: below the rail and no longer behind him than when held up. */
const TAIL_LOW = [[0, 0.012, -0.044], [0, 0.028, -0.084], [0, 0.048, -0.116], [0, 0.072, -0.138], [0, 0.1, -0.148], [0, 0.13, -0.146]];

/**
 * Walking low, as a fox slips under a fence: legs bent, head down between his shoulders and drawn in, ears flat back
 * and tail low. `deep` 0 is his walk, 1 as low as he goes.
 * @returns {Sheet}
 */
export function crouching(k, deep) {
  const s = walking(k);
  for (const key of ['p', 'm', 'c']) s[`${key}y`] -= 0.13 * deep;
  s.ny -= 0.085 * deep;
  s.nz -= 0.012 * deep;
  s.hy -= 0.13 * deep;
  s.hz -= 0.03 * deep;
  Object.assign(s, { ear: 0.95 * deep, knee: s.knee + 0.35 * deep, elbow: s.elbow + 0.4 * deep });
  const up = [0, 1, 2, 3, 4, 5].map((i) => [s[`t${i}x`], s[`t${i}y`], s[`t${i}z`]]);
  tail(s, up.map(([x, y, z], i) => [x, y + (TAIL_LOW[i][1] - y) * deep, z + (TAIL_LOW[i][2] - z) * deep]));
  return s;
}

/** His shoulder as he sits, its height and how far ahead, and how far from it his wrist is held. */
const SITS_SHOULDER = [0.28, 0.04];
const ARM = 0.2;

/**
 * A fox's greeting: sitting, the right paw held out before him with a bent wrist, patting the air, his ears out, his
 * mouth open and his rump and tail wriggling. `swing` from -1 (the paw held out low) to 1 (up beside his chin, his tail up too).
 * @returns {Sheet}
 */
export function waving(swing) {
  const s = sitting();
  const k = (swing + 1) / 2;
  // The arm swings out from the shoulder, from level to up beside his chin, and the paw hangs from the wrist.
  const lift = -0.25 + 0.83 * k;
  const fold = 0.95 - 0.6 * k;
  // His shoulder goes along, as a dog's does.
  Object.assign(s, { shz: s.shz + 0.028, shy: 0.012 * k });
  const [y, z] = [SITS_SHOULDER[0] + ARM * sin(lift), SITS_SHOULDER[1] + ARM * cos(lift)];
  paw(s, 'fR', -0.115, y - WRIST[1] * cos(fold) + WRIST[2] * sin(fold), z - WRIST[2] * cos(fold) - WRIST[1] * sin(fold), fold, 0.8 - 0.5 * k);
  Object.assign(s, { mouth: 0.7, hr: 0.14 + 0.03 * swing, hx: 0.015, hp: -0.04, ear: -0.1, hw: -min(TURNED, 1.15) });
  s.px = 0.012 * swing;
  s.mx = 0.006 * swing;
  // His tail beats along: the white of its tip is seen from far.
  s.t3y += 0.045 * k;
  s.t4y += 0.11 * k;
  s.t5y += 0.18 * k;
  s.t4x += 0.02 * swing;
  s.t5x += 0.04 * swing;
  return s;
}

/** Sitting, one paw stretched out to what helps. @returns {Sheet} */
export function pointing() {
  const s = sitting();
  paw(s, 'fR', -0.075, 0.285, 0.27, 0.15, 0.1);
  Object.assign(s, { mouth: 0.3, hp: -0.06 });
  return s;
}

/** Up on his hind legs, front paws on what stands before him, its top `top` high. @returns {Sheet} */
function reared(top) {
  const s = standing();
  spine(s, [[0.205, -0.135], [0.295, -0.092], [0.385, -0.05], [0.448, -0.02], [0.575, 0.04]]);
  Object.assign(s, { shy: 0.02, shz: 0.028, hpy: 0, hpz: 0.012, knee: 1.0, elbow: 0.8, hp: 0.3 });
  pair(s, 'f', 0.08, top, 0.135, -0.5, -0.2);
  pair(s, 'h', 0.09, 0.024, -0.13);
  tail(s, TAIL_PROP);
  return s;
}

/** At a bin: a paper in his mouth (0), his nose half way (1) and down in it (2), up again without (3), pleased (4). */
export function binning(n) {
  const s = reared(0.3);
  const low = [0, 0.5, 1, 0.5, 0][n];
  s.hy -= 0.05 * low;
  s.hz += 0.035 * low;
  s.ny -= 0.02 * low;
  Object.assign(s, { hp: [0.2, 0.48, 0.75, 0.4, 0.05][n], mouth: n === 4 ? 0.5 : 0, ear: n === 4 ? -0.1 : 0.2 });
  return s;
}
