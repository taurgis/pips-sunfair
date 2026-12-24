/**
 * @file How the pieces of the giant elephant stand in any posture: lying asleep, getting up, and standing with her
 * weight going from side to side. Pure numbers, so that her pictures (art/models/giants/), her waking and her ride
 * all place the same shapes in the same way. Places are in her own measures, in tiles: x to her left, y up, z to
 * where she looks. Angles are in radians.
 *
 * What a real elephant does was looked up first:
 * - Asleep she mostly stands, but a young one often lies on her belly with her legs folded under her
 *   (elephantecology.weebly.com, morphology; Gravett and others 2017, PMC5382951). Ours lies, so that a child sees
 *   at once that she sleeps.
 * - Waking she yawns: the mouth opens slowly, stays open and snaps shut (Rossman and others 2017, PMC5328991).
 * - Getting up from her belly she first pushes herself up on her front legs, as a dog that sits, and only then on
 *   her hind legs (Schiffmann and others 2018, asesg.org/PDFfiles/2018/48-30-Schiffmann.pdf). A foot is always on the
 *   ground and she never jumps.
 */

/** The neck, round which the head nods: height and z. Her head is large, as of a young one. */
const NECK = [3.3, 0.72];
export const BIG = 1.2;
/** How much lower the body is when she lies on her belly. */
export const LYING = 1.06;
/** The middle of her body, round which it tips as she gets up: height and z. */
export const BODY = [2.3, -0.75];
/** Where her jaw hangs, and where her eyes and ears are, in the head as it is modelled. */
export const JAW = [0, 2.95, 1.1];
const EAR_ROOT = [0.58, 3.7, 1.02];
export const TAIL_ROOT = [0, 2.8, -2.36];
/** The length of the pieces of a leg: thigh or upper arm, shin or forearm, foot. */
export const PIECE = { upper: 1.05, lower: 0.82, foot: 0.44 };
export const TRUNK_PIECES = 8;

/** Places of a leg from the body down, of the side at x > 0: [x, height, z]. */
const FRONT = {
  stand: [[0.6, 2.3, 0.05], [0.8, 1.36, 0.1], [0.82, 0.6, 0.14], [0.82, 0.16, 0.16]],
  /* Lying: forearms flat on the ground beside her head, the soles back. */
  lie: [[0.55, 1.1, 0.0], [0.98, 0.5, -0.05], [1.08, 0.44, 0.86], [1.08, 0.44, 1.3]],
  /* The first of the getting up: the feet come forward, under the chest. */
  out: [[0.62, 1.75, 0.12], [0.9, 0.94, 0.18], [0.88, 0.52, 0.86], [0.88, 0.2, 1.08]],
};
const HIND = {
  stand: [[0.58, 2.25, -1.72], [0.8, 1.36, -1.6], [0.82, 0.6, -1.82], [0.82, 0.16, -1.8]],
  /* Lying: folded flat, knees forward, the feet beside the rump. */
  lie: [[0.62, 1.05, -1.65], [1.1, 0.52, -1.02], [1.22, 0.44, -1.76], [1.2, 0.44, -2.2]],
  /* Pushing up: the feet go under her. */
  push: [[0.66, 1.75, -1.75], [1.0, 0.94, -1.2], [0.96, 0.48, -1.85], [0.92, 0.18, -1.77]],
};

/** How the trunk hangs: places of its middle from the face to the tip, with the head level and standing. */
export const TRUNKS = {
  hang: [[0, 3.1, 2.2], [0, 2.45, 2.42], [0, 1.75, 2.4], [0, 1.2, 2.32], [0, 0.86, 2.3], [0, 0.76, 2.4], [0, 0.93, 2.47]],
  /** Lying: out of the face onto the ground, the end curled round to one side. */
  floor: [[0, 0.75, 2.2], [0, 0.32, 2.45], [0.05, 0.2, 2.66], [0.4, 0.18, 2.7], [0.74, 0.17, 2.5], [0.82, 0.16, 2.2], [0.66, 0.16, 2.08]],
  /** Lifted to smell the air. */
  sniff: [[0, 3.1, 2.22], [0, 2.55, 2.55], [0, 2.2, 2.82], [0, 2.14, 3.12], [0, 2.26, 3.4], [0, 2.46, 3.6], [0, 2.7, 3.7]],
  /** High over her head, to drink, spray and trumpet. */
  high: [[0, 3.2, 2.25], [0, 3.1, 2.68], [0, 3.45, 3.0], [0, 4.0, 3.08], [0, 4.5, 3.02], [0, 4.85, 3.06], [0, 5.06, 3.22]],
  /** Curled up under the mouth, so that the yawn is seen. */
  curl: [[0, 3.0, 2.22], [0, 2.35, 2.58], [0, 1.85, 2.76], [0, 1.5, 2.62], [0, 1.5, 2.4], [0, 1.72, 2.32], [0, 1.9, 2.46]],
};

const clamp = (v) => Math.max(0, Math.min(1, v));
const smooth = (u) => { const s = clamp(u); return s * s * (3 - 2 * s); };
const lerp = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);

/** The value at `u` of keys [when, value], eased from one to the next. */
export function through(keys, u) {
  let i = 0;
  while (i < keys.length - 2 && u > keys[i + 1][0]) i++;
  const [a, from] = keys[i];
  const [b, to] = keys[i + 1];
  return from + (to - from) * smooth((u - a) / (b - a));
}

/* A leg at `half`: 0 lying, 0.5 on the way, 1 standing. */
const legAt = (poses, mid, half) => (half < 0.5
  ? poses.lie.map((p, i) => lerp(p, poses[mid][i], smooth(half * 2)))
  : poses[mid].map((p, i) => lerp(p, poses.stand[i], smooth(half * 2 - 1))));

/** How she is when she has got up as far as `u`: the legs, and how much lower her chest and rump are. */
export function rising(u) {
  const front = through([[0.1, 0], [0.35, 0.5], [0.6, 1]], u);
  const hind = through([[0.5, 0], [0.72, 0.5], [0.95, 1]], u);
  return {
    front: legAt(FRONT, 'out', front),
    hind: legAt(HIND, 'push', hind),
    chest: LYING * (1 - through([[0.3, 0], [0.62, 1]], u)),
    rump: LYING * (1 - through([[0.62, 0], [0.95, 1]], u)),
  };
}

/* ------------------------------------------------------------------ turning */

/* 3 x 3 matrices, row by row. */
const times = (a, b) => [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c]));
const aboutX = (a) => [1, 0, 0, 0, Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a)];
const aboutY = (a) => [Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a)];
const aboutZ = (a) => [Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a), 0, 0, 0, 1];
const apply = (m, [x, y, z]) => [0, 1, 2].map((r) => m[r * 3] * x + m[r * 3 + 1] * y + m[r * 3 + 2] * z);
const STILL = aboutX(0);

/** A turn as the three of a `RidePart`: first roll about z, then pitch about x, then turn about y. */
function turns(m) {
  const pitch = Math.asin(Math.max(-1, Math.min(1, -m[5])));
  return { turn: Math.atan2(m[2], m[8]), pitch, roll: Math.atan2(m[3], m[4]) };
}

/** The turn of a piece that is modelled downward from its hinge and has to point along `d`. */
function pointing([x, y, z]) {
  const length = Math.hypot(x, y, z) || 1;
  return { turn: 0, pitch: Math.atan2(-z, -y), roll: Math.asin(Math.max(-1, Math.min(1, x / length))) };
}

/* ------------------------------------------------------------------ the parts */

/** A part at `at`, turned `m` (a matrix) or `angles`. */
const part = (shape, at, angles) => ({
  shape, x: at[0], y: at[1], z: at[2], turn: angles.turn ?? 0, pitch: angles.pitch ?? 0, roll: angles.roll ?? 0,
});

/** A place of the skull as it is modelled, from the neck, on the larger head. */
const fromNeck = ([x, y, z]) => [x * BIG, (y - 3.35) * BIG, (z - 0.8) * BIG];

function catmull(points, u) {
  const n = points.length - 1;
  const i = Math.min(n - 1, Math.floor(u * n));
  const t = u * n - i;
  const [p0, p1, p2, p3] = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(n, i + 2)]];
  return p1.map((v, k) => 0.5 * (2 * v + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * v + 4 * p2[k] - p3[k]) * t * t
    + (3 * v - p0[k] - 3 * p2[k] + p3[k]) * t * t * t));
}

/** Places at even distances along the way through `points`: `n` pieces, so `n` + 1 places. */
export function evenly(points, n) {
  const fine = Array.from({ length: 49 }, (_, i) => catmull(points, i / 48));
  const far = [0];
  for (let i = 1; i < fine.length; i++) far.push(far[i - 1] + Math.hypot(...fine[i].map((v, k) => v - fine[i - 1][k])));
  let at = 1;
  return Array.from({ length: n + 1 }, (_, i) => {
    const want = (far[48] * i) / n;
    while (at < 48 && far[at] < want) at++;
    const span = far[at] - far[at - 1];
    return lerp(fine[at - 1], fine[at], span ? clamp((want - far[at - 1]) / span) : 0);
  });
}

/** The way of the trunk: the face takes its root with it, its end hangs or lies where it wants. */
function trunkWay(head, pose) {
  let [from, to, u] = pose.trunk;
  /* Up over her head she swings it out forward: straight from hanging to high it would fold up into a stump. */
  if (to === 'high') [from, to, u] = u < 0.5 ? [from, 'sniff', u * 2] : ['sniff', 'high', u * 2 - 1];
  else if (from === 'high') [from, to, u] = u < 0.5 ? ['high', 'sniff', u * 2] : ['sniff', to, u * 2 - 1];
  const free = TRUNKS[from].map((p, i) => lerp(p, TRUNKS[to][i], u));
  const lies = (name) => (name === 'floor' ? 1 : 0);
  const resting = lies(from) * (1 - u) + lies(to) * u;
  const nodded = (p, k) => {
    const share = (1 - k) * (1 - resting);
    const [x, y, z] = apply(times(aboutY(head.look * share), aboutX(head.droop * share)), [p[0], p[1] - NECK[0], p[2] - NECK[1]]);
    return [x, NECK[0] + y - head.sunk * share, NECK[1] + z];
  };
  const root = apply(head.matrix, fromNeck([0, 3.2, 1.64])).map((v, k) => v + head.at[k]);
  const first = nodded(free[0], 0);
  return free.map((p, i) => {
    const k = i / (free.length - 1);
    const at = i === 0 ? root : nodded(p, k).map((v, j) => v + (root[j] - first[j]) * (1 - k) ** 3);
    return [at[0] + (pose.curl ?? 0) * k * k * 0.5, Math.max(0.13, at[1]), at[2]];
  });
}

/** The posture of a standing elephant; give only what differs. See `rig`. */
const POSTURE = Object.freeze({
  up: 1, breath: 0.3, lean: 0, swish: 0, droop: 0, drop: 0, look: 0, lid: 0, jaw: 0, flapLeft: 0, flapRight: 0,
  down: 0, limp: 0, trunk: ['hang', 'hang', 0], curl: 0, saddle: null, sag: 0,
});

/**
 * Every part of the elephant in a posture, in a fixed order: the shape and where it goes.
 *   `up`: how far she has got up, 0 on her belly to 1. `breath` 0 to 1. `lean`: her weight to one side, as the angle
 *   of her body over her feet. `swish` of the tail. `droop` of the head, `drop`: how far lower it is, `look`: turned
 *   to her left. `lid` 0 open, 0.5 half, 1 closed. `jaw` 0 to 1. `flapLeft` and `flapRight` of the ears, `down`:
 *   they hang, `limp`: flat and low, asleep. `trunk`: [from, to, how far] of `TRUNKS`, `curl`: its end to one side.
 *   `saddle`: null for none, else how far above its place the basket still is. `sag`: how far she dips under a load.
 */
export function rig(given) {
  const pose = { ...POSTURE, ...given };
  const lie = rising(pose.up);
  const lean = aboutZ(pose.lean);
  const parts = [];
  const swayed = (at) => apply(lean, at);
  /* The body tips as her chest and rump go up one after the other. */
  const lowered = lie.rump + (lie.chest - lie.rump) * clamp((BODY[1] + 1.75) / 1.8);
  const tip = Math.atan2(lie.chest - lie.rump, 1.8);
  const bodyAt = swayed([0, BODY[0] - lowered - pose.sag + (pose.breath - 0.3) * 0.04, BODY[1]]);
  const body = turns(times(lean, aboutX(tip)));
  parts.push(part(pose.up < 0.45 ? 'bodyLie' : 'body', bodyAt, body));
  if (pose.saddle !== null) parts.push(part('saddle', [bodyAt[0], bodyAt[1] + pose.saddle, bodyAt[2]], body));

  /* The head nods, turns and is carried by the body. */
  const sunk = pose.drop + pose.sag + Math.max(0, pose.droop) * 0.45;
  const matrix = times(aboutY(pose.look), aboutX(pose.droop));
  const neck = swayed([0, NECK[0] - sunk, NECK[1]]);
  const head = { matrix: times(lean, matrix), at: neck, droop: pose.droop, look: pose.look, sunk };
  const nod = turns(head.matrix);
  parts.push(part('head', neck, nod));
  parts.push(part(pose.lid >= 0.75 ? 'eyesShut' : pose.lid > 0.25 ? 'eyesHalf' : 'eyesOpen', neck, nod));
  const hinge = apply(head.matrix, fromNeck(JAW)).map((v, k) => v + neck[k]);
  parts.push(part('jaw', hinge, turns(times(head.matrix, aboutX(pose.jaw * 0.6)))));
  for (const side of [1, -1]) {
    const flap = side > 0 ? pose.flapLeft : pose.flapRight;
    const root = apply(head.matrix, fromNeck([EAR_ROOT[0] * side, EAR_ROOT[1] - pose.limp * 0.08, EAR_ROOT[2]])).map((v, k) => v + neck[k]);
    const own = times(aboutY(side * (0.7 - flap + pose.limp * 0.12)), aboutZ(-side * (pose.down + pose.limp * 0.62)));
    parts.push(part(side > 0 ? 'earLeft' : 'earRight', root, turns(times(head.matrix, own))));
  }

  /* The trunk in pieces along its way. */
  const way = evenly(trunkWay({ ...head, matrix: head.matrix, at: neck }, pose), TRUNK_PIECES);
  for (let i = 0; i < TRUNK_PIECES; i++) parts.push(part(`trunk${i}`, way[i], pointing(way[i + 1].map((v, k) => v - way[i][k]))));

  /* The legs: from the body, which leans and tips, to the feet, which stay. */
  for (const [name, joints] of [['front', lie.front], ['hind', lie.hind]]) {
    for (const side of [1, -1]) {
      const [a, b, c, d] = joints.map(([x, y, z]) => [x * side, y, z]);
      const hip = swayed([a[0], a[1] - pose.sag, a[2]]);
      const knee = swayed(b).map((v, k) => v * 0.7 + b[k] * 0.3);
      /* What is too long of a piece goes up into the one above, not into the ground: the upper piece and the
         foot are placed from their lower end. */
      const hung = (from, to, piece) => {
        const long = Math.hypot(...to.map((v, k) => v - from[k]));
        return long < PIECE[piece] ? to.map((v, k) => v - ((v - from[k]) * PIECE[piece]) / long) : from;
      };
      for (const [piece, from, to] of [['Upper', hung(hip, knee, 'upper'), knee], ['Lower', knee, c], ['Foot', hung(c, d, 'foot'), d]]) {
        parts.push(part(`${name}${piece}`, from, pointing(to.map((v, k) => v - from[k]))));
      }
    }
  }

  const drop = lie.rump;
  const root = swayed([TAIL_ROOT[0], TAIL_ROOT[1] - drop - pose.sag, TAIL_ROOT[2]]);
  parts.push(part('tail', root, { roll: pose.swish * 0.4 + pose.lean }));
  return { parts, trunkTip: way[TRUNK_PIECES], matrix: pose.lean ? lean : STILL };
}
