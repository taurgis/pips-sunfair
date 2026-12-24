/**
 * @file The body of the giant elephant and what hangs from it: a round barrel with soft shoulders and hips, the
 * pieces of four short thick legs and the tail. A gentle giant that a child wants to hug, with the measures of the
 * drawing in docs/rides/drawings/elephant.svg, in tiles, looking to +z. Every piece is modelled round its own hinge:
 * shared/elephant/rig.js says where each goes.
 */
import { ball, group, mesh, nub, tube } from '../../kit/index.js';
import { BODY, LYING, PIECE, TAIL_ROOT } from '../../../src/shared/elephant/rig.js';
import { barrel, calmer, limb } from './elephant-loft.js';

export const SKIN = '#a9b7cc';
export const FOLD = '#8595ae';
export const HAIR = '#415263';
export const NAIL = '#fff3dc';
export const PINK = '#ffb9c6';
export const VEIN = '#e88fa2';

/** The barrel, from the tail to the chest: [z, middle, half width, up, down]. `breath` widens the flanks. */
export const barrelRings = (breath) => {
  const b = (breath - 0.3) * 0.08;
  return [
    [-2.48, 2.45, 0.22, 0.3, 0.3],
    [-2.3, 2.36, 0.86, 0.82, 0.9],
    [-1.85, 2.3, 1.24 + b * 0.3, 1.18, 1.18],
    [-1.3, 2.28, 1.36 + b, 1.18 + b * 0.5, 1.26 + b],
    [-0.7, 2.28, 1.4 + b, 1.15 + b * 0.5, 1.28 + b],
    [-0.1, 2.36, 1.3 + b * 0.8, 1.2, 1.24 + b],
    [0.42, 2.5, 1.1, 1.1, 1.06],
    [0.82, 2.75, 0.82, 0.92, 0.88],
    [1.08, 2.92, 0.46, 0.6, 0.6],
  ];
};

/** Where the legs go into her: soft mounds, so that leg and body are one skin. [z, height, half width, radii] */
const MOUNDS = [[0.02, 2.0, 0.74, [0.6, 0.86, 0.72]], [-1.68, 1.96, 0.76, [0.64, 0.9, 0.8]]];

/** The barrel with its shoulders and hips, round its middle. Lying, the belly is flat on the ground and wider. */
export function bodyShape(lying, breath = lying ? 0.6 : 0.3) {
  const skin = barrel(barrelRings(breath), SKIN, { per: 6, round: 36 });
  const mounds = MOUNDS.flatMap(([z, y, w, r]) => [1, -1].map((s) => calmer(ball([w * s, y, z], r, SKIN, { seg: [18, 14] }), 0.3)));
  const height = BODY[0] - (lying ? LYING : 0);
  for (const g of [skin, ...mounds]) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let y = p.getY(i) - (BODY[0] - height);
      const wide = lying ? Math.max(0, 0.6 - y) * 0.2 : 0;
      if (lying) y = Math.max(0.03, y);
      p.setXYZ(i, p.getX(i) * (1 + wide), y - height, p.getZ(i) - BODY[1]);
    }
    if (lying) g.computeVertexNormals();
  }
  return mesh([skin, ...mounds]);
}

/** The half thickness of the pieces of a leg, at its hinge and at its end. */
const THICK = {
  front: { upper: [0.53, 0.46], lower: [0.45, 0.4], foot: [0.39, 0.43] },
  hind: { upper: [0.6, 0.48], lower: [0.46, 0.4], foot: [0.39, 0.43] },
};

/** How far the pad of a foot bulges under it. */
const SOLE = 0.14;

/** A piece of a leg, hanging from its hinge at 0. A foot ends in a round pad, with round nails at its front. */
export function legShape(which, piece) {
  const [top, end] = THICK[which][piece];
  const length = PIECE[piece];
  const foot = piece === 'foot';
  const joints = [[0, 0, 0, top], [0, -length * 0.5, 0, (top + end) / 2 - (foot ? 0.02 : 0)], [0, -length, 0, end]];
  const parts = [
    limb(joints, SKIN, { calm: 0.45, floor: false, caps: false, round: 20, per: 4 }),
    calmer(ball([0, 0, 0], [top * 1.02, top * 1.02, top * 1.02], SKIN, { seg: [16, 12] }), 0.45),
  ];
  if (!foot) parts.push(calmer(ball([0, -length, 0], [end * 1.02, end * 1.02, end * 1.02], SKIN, { seg: [16, 12] }), 0.45));
  else {
    /* The round pad under the sole. */
    parts.push(calmer(ball([0, -length, 0], [end, SOLE, end], SKIN, { seg: [20, 12] }), 0.3));
    const toes = which === 'front' ? [-0.72, -0.24, 0.24, 0.72] : [-0.48, 0, 0.48];
    parts.push(...toes.map((a) => nub([Math.sin(a) * end * 0.95, 0.03 - length, Math.cos(a) * end * 0.95], [0.095, 0.1, 0.06], NAIL, [0, a, 0])));
  }
  /* The crease across the front of each knee. */
  if (piece === 'upper') parts.push(tube({
    path: Array.from({ length: 7 }, (_, i) => {
      const a = (i / 6 - 0.5) * 2;
      return [Math.sin(a) * end * 1.03, -length * 0.86 - (1 - a * a) * 0.05, Math.cos(a) * end * 1.03];
    }),
    steps: 16,
    ring: 4,
    radius: () => 0.015,
    color: (t, th, c) => c.set(FOLD),
  }));
  return group(mesh(parts));
}

/** The tail, hanging from high on the rump, with a brush of dark hairs. */
export function tailShape() {
  const at = (x, y, z) => [x - TAIL_ROOT[0], y - TAIL_ROOT[1], z - TAIL_ROOT[2]];
  return group(mesh([
    tube({
      path: [at(0, 2.82, -2.34), at(0, 2.45, -2.56), at(0, 1.9, -2.6), at(0, 1.45, -2.55)],
      steps: 14,
      ring: 8,
      radius: (t) => 0.13 - t * 0.07,
      color: (t, th, c) => c.set(SKIN),
    }),
    nub(at(0, 1.32, -2.54), [0.11, 0.2, 0.11], HAIR),
  ]));
}
