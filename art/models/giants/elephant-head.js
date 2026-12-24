/**
 * @file The head of the giant elephant in pieces, apart from her body so that moving it costs little: skull with
 * tusks, eyes, lower jaw, ears and the trunk in eight pieces. Every piece is modelled round its own hinge:
 * shared/elephant/rig.js says where each goes, and what a real elephant does.
 */
import { INK, ball, both, group, mesh, nub, tube } from '../../kit/index.js';
import { BIG, JAW, TRUNKS, TRUNK_PIECES, evenly } from '../../../src/shared/elephant/rig.js';
import { FOLD, HAIR, NAIL, PINK, SKIN, VEIN } from './elephant-body.js';
import { calmer, earShape, limb } from './elephant-loft.js';

/** The skull as it is modelled, moved to its hinge at [x, height, z] of that model and made as large as she is. */
function onSkull([x, y, z], ...parts) {
  const inner = group(mesh(parts.flat()));
  inner.position.set(-x * BIG, -y * BIG, -z * BIG);
  inner.scale.setScalar(BIG);
  return group(inner);
}
const NECKED = [0, 3.35, 0.8];

/** The skull, with the high forehead, the root of the trunk, soft cheeks, a small smile and short round tusks. */
export const skullShape = () => onSkull(NECKED,
  ball([0, 3.62, 1.18], [0.74, 0.7, 0.68], SKIN, { seg: [24, 18] }),
  ball([0, 3.9, 1.22], [0.6, 0.5, 0.55], SKIN, { seg: [20, 14] }),
  ball([0, 3.25, 1.55], [0.5, 0.58, 0.46], SKIN, { seg: [20, 14] }),
  ...both((s) => ball([0.34 * s, 3.05, 1.5], [0.24, 0.3, 0.3], SKIN)),
  ...both((s) => nub([0.5 * s, 3.16, 1.62], [0.15, 0.095, 0.06], '#ffb1c2', [0, 0.65 * s, 0])),
  ...both((s) => tube({
    path: [[0.3 * s, 2.93, 1.84], [0.4 * s, 2.87, 1.79], [0.5 * s, 2.93, 1.68], [0.54 * s, 3.01, 1.6]],
    steps: 12,
    ring: 5,
    radius: (t) => 0.02 + Math.sin(t * Math.PI) * 0.006,
    color: (t, th, c) => c.set(INK),
  })),
  /* Tusks, short and round at the end, so that nothing about her is sharp. */
  ...both((s) => [
    tube({
      path: [[0.33 * s, 2.96, 1.72], [0.44 * s, 2.7, 1.94], [0.47 * s, 2.62, 2.14]],
      steps: 12,
      ring: 10,
      radius: (t) => 0.12 - t * 0.035,
      color: (t, th, c) => c.set(NAIL),
    }),
    nub([0.47 * s, 2.62, 2.14], [0.083, 0.083, 0.083], NAIL),
    nub([0.32 * s, 2.99, 1.73], [0.15, 0.15, 0.13], SKIN),
  ]),
  /* The few long hairs on her head, to be seen from close by. */
  ...[-0.16, -0.05, 0.07, 0.17].map((x, i) => tube({
    path: [[x, 4.34, 1.24], [x * 1.3, 4.5 + (i % 2) * 0.05, 1.27], [x * 1.9, 4.55, 1.36]],
    steps: 6,
    ring: 4,
    radius: (t) => 0.018 - t * 0.008,
    color: (t, th, c) => c.set(HAIR),
  })));

/** How far the skin of the face comes forward at [x, height]: the skull or the root of the trunk. */
function faceAt(x, y) {
  const front = (cy, cz, rx, ry, rz) => cz + rz * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2 - ((y - cy) / ry) ** 2));
  return Math.max(front(3.62, 1.18, 0.74, 0.7, 0.68), front(3.25, 1.55, 0.5, 0.58, 0.46));
}

/** Eyes: `open`, `half` or `shut`. Large and dark, set in the head, with a light in them; shut, two round arcs. */
export const eyesShape = (how) => onSkull(NECKED, both((s) => {
  const [x, y, z] = [0.43 * s, 3.47, 1.69];
  const turn = [0, 0.5 * s, 0];
  if (how === 'shut') {
    /* Level arcs that sag in the middle, each point just above the skin, so that the whole arc is seen. */
    const arc = Array.from({ length: 7 }, (_, i) => {
      const u = i / 3 - 1;
      const [px, py] = [x + u * 0.16 * s, y + 0.05 - (1 - u * u) * 0.11];
      return [px, py, faceAt(Math.abs(px), py) + 0.025];
    });
    return [tube({ path: arc, steps: 16, ring: 7, radius: (t) => 0.026 + Math.sin(t * Math.PI) * 0.012, color: (t, th, c) => c.set(INK) })];
  }
  const parts = [
    nub([x, y, z], [0.135, 0.17, 0.08], INK, turn),
    nub([x + 0.035 * s, y + 0.07, z + 0.085], [0.045, 0.052, 0.022], '#ffffff', turn),
    nub([x - 0.04 * s, y - 0.065, z + 0.09], [0.02, 0.022, 0.01], '#ffffff', turn),
  ];
  if (how === 'half') parts.push(nub([x, y + 0.1, z + 0.02], [0.145, 0.095, 0.1], SKIN, turn));
  return parts;
}));

/** The lower jaw with the pointed chin and, hidden in the head while the mouth is shut, the inside of the mouth. */
export const jawShape = () => onSkull(JAW,
  ball([0, 2.78, 1.45], [0.3, 0.17, 0.4], SKIN),
  ball([0, 2.69, 1.72], [0.15, 0.1, 0.17], SKIN),
  ball([0, 2.88, 1.62], [0.27, 0.1, 0.27], '#6d2a2b'),
  ball([0, 2.93, 1.7], [0.16, 0.055, 0.2], '#ff7a9d'));

/** An African elephant's ear: large, round above, hanging to a point below, as in the drawing. */
const EAR = [[0, 0.5], [0.3, 0.72], [0.68, 0.7], [0.92, 0.38], [0.94, -0.18], [0.74, -0.78], [0.42, -1.22], [0.2, -1.0], [0.04, -0.5]];

/** The ear on `side` (1 to her left, -1 to her right), from where it grows out of the head. */
export function earsShape(side) {
  /* Mirrored, the outline runs the other way round, so that the front stays the front. */
  const scaled = (k) => (side > 0 ? EAR : [...EAR].reverse()).map(([u, v]) => [u * k * side, v * k]);
  const [skinFront, skinBack] = earShape(scaled(1), [0.4 * side, -0.1], SKIN, SKIN, { bend: 0.12, thick: 0.1 });
  const [inner] = earShape(scaled(0.72), [0.3 * side, -0.07], PINK, PINK, { bend: 0.09, thick: 0.01 });
  inner.translate(0.13 * side, -0.02, 0.12);
  const veins = [0.35, 0.0, -0.4].map((v) => tube({
    path: [[0.18 * side, v * 0.35, 0.17], [0.45 * side, v * 0.7, 0.18], [0.64 * side, v * 0.95 - 0.06, 0.17]],
    steps: 8,
    ring: 4,
    radius: (t) => 0.016 * (1 - t * 0.6),
    color: (t, th, c) => c.set(VEIN),
  }));
  const g = mesh([skinFront, skinBack, inner, ...veins]);
  g.scale.setScalar(0.96 * BIG);
  return group(g);
}

/** The half thickness of the trunk, from the face to the tip. */
const RADII = [0.45, 0.36, 0.29, 0.235, 0.195, 0.165, 0.14, 0.125, 0.115];
const HANG = evenly(TRUNKS.hang, TRUNK_PIECES);

/** Piece `i` of the trunk, hanging from its hinge, with a fold round its end; the last one has the tip. */
export function trunkShape(i) {
  const length = Math.hypot(...HANG[i + 1].map((v, k) => v - HANG[i][k]));
  const [top, end] = [RADII[i], RADII[i + 1]];
  const parts = [
    limb([[0, 0, 0, top], [0, -length / 2, 0, (top + end) / 2], [0, -length, 0, end]], SKIN, { calm: 0.35, floor: false, caps: false, round: 16, per: 3 }),
    calmer(ball([0, 0, 0], [top * 1.02, top * 1.02, top * 1.02], SKIN, { seg: [14, 10] }), 0.35),
  ];
  if (i > 0 && i < TRUNK_PIECES - 1) {
    const ring = Array.from({ length: 13 }, (_, j) => {
      const a = (j / 12) * Math.PI * 2;
      return [Math.sin(a) * end * 0.99, -length, Math.cos(a) * end * 0.99];
    });
    parts.push(tube({ path: ring, steps: 24, ring: 4, radius: () => 0.014, color: (t, th, c) => c.set(FOLD) }));
  }
  if (i === TRUNK_PIECES - 1) {
    parts.push(nub([0, -length, 0], [end, end, end], SKIN));
    /* The two fingers at the tip of an African elephant's trunk. */
    parts.push(...both((s) => nub([0.055 * s, -length, 0.075], [0.055, 0.055, 0.08], s > 0 ? PINK : SKIN)));
  }
  return group(mesh(parts));
}
