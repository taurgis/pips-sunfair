/**
 * @file The shelter: a tent roof on four poles with an edge that droops, guy ropes and a little flag. In rain it drips
 * from the edge: `drip0` to `drip3` are drawn over it (`shelterDrips` in render/crowd/friends.js).
 */
import * as THREE from 'three';
import {
  ball, box, cyl, footPoint, group, mesh, nub, paintFlat, postPoint, rim, rod, role, topPoint,
} from '../../kit/index.js';
import { facets } from './stall-parts.js';

const POLES = [[-0.41, 0.41], [0.41, 0.41], [-0.41, -0.41], [0.41, -0.41]];
const EDGE = 0.93;
const HALF = 0.49;

/**
 * The roof: four slopes of cloth in two colours up to a point, with its under side a little lower. So it is a closed
 * body: two faces on the same points would be folded away when the shape for the ride is made smaller.
 */
function roof() {
  const top = [0, 1.34, 0];
  const inner = [0, 1.31, 0];
  const corners = [[-HALF, HALF], [HALF, HALF], [HALF, -HALF], [-HALF, -HALF]];
  return corners.flatMap((from, k) => {
    const to = corners[(k + 1) % 4];
    const mid = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
    // the cloth sags between the poles, so each side is two panels
    const face = (points, colour) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3));
      return paintFlat(facets(g), colour);
    };
    const panel = (a, b, colour) => [face([a, b, top], colour), face([b, a, inner], colour)];
    const c0 = [from[0], EDGE + 0.05, from[1]];
    const c1 = [mid[0] * 0.98, EDGE - 0.02, mid[1] * 0.98];
    const c2 = [to[0], EDGE + 0.05, to[1]];
    const colour = k % 2 ? role('car2') : role('car2', 'light');
    return [...panel(c0, c1, colour), ...panel(c1, c2, colour)];
  });
}

/** The drooping edge: flaps that hang lowest in the middle of each side. */
function valance() {
  return [[0, 1], [1, 0], [0, -1], [-1, 0]].flatMap(([nx, nz]) => Array.from({ length: 6 }, (_, i) => {
    const s = (i + 0.5) / 6;
    const along = -HALF + s * HALF * 2;
    const x = nx ? nx * HALF : along;
    const z = nz ? nz * HALF : along;
    const sag = Math.sin(s * Math.PI) * 0.07;
    return ball([x, EDGE + 0.04 - sag, z], nx ? [0.018, 0.07, 0.092] : [0.092, 0.07, 0.018], i % 2 ? role('roof2') : role('car2'));
  }));
}

const make = () => group(
  mesh([
    ...POLES.map(([x, z]) => cyl(0.022, 0.026, 1, role('post'), [x, 0.5, z], 8)),
    ...POLES.flatMap(([x, z]) => [
      rod([[x * 1.12, EDGE + 0.04, z * 1.12], [x * 1.2, 0.01, z * 1.2]], 0.006, '#fff3c9', 3),
      box(0.03, 0.05, 0.03, 0.006, '#8a5a34', [x * 1.2, 0.02, z * 1.2]),
      nub([x, EDGE + 0.09, z], [0.03, 0.03, 0.03], role('trim')),
    ]),
    ...roof(),
    ...valance(),
    rod([[0, 1.33, 0], [0, 1.52, 0]], 0.012, role('post'), 3),
    ball([0.075, 1.48, 0], [0.075, 0.042, 0.008], role('trim')),
    // a bench crate with a folded cloth, under the roof at the back
    box(0.34, 0.1, 0.14, 0.014, '#c78d5c', [-0.14, 0.05, -0.3]),
    box(0.16, 0.035, 0.12, 0.008, '#ff9dbb', [-0.2, 0.118, -0.3]),
  ]),
  rim([[-HALF, EDGE + 0.02, HALF, 0], [0, EDGE - 0.08, HALF, 0], [HALF, EDGE + 0.02, HALF, 0]]),
  rim([[HALF, EDGE + 0.02, HALF, 0.25], [HALF, EDGE - 0.08, 0, 0.25], [HALF, EDGE + 0.02, -HALF, 0.25]]),
  ...[[-0.41, 0.41], [0.41, 0.41]].map(([x, z]) => postPoint(x, 0.75, z)),
  topPoint(0, 1.52, 0, 0.1),
  footPoint(0.41, 0.41),
  footPoint(-0.41, -0.41),
);

/** Drops that fall from the edge, `p` of one round, each place a little after the other. */
function drips(p) {
  return group(mesh([[0, 1], [1, 0], [0, -1], [-1, 0]].flatMap(([nx, nz], side) => [-0.32, -0.02, 0.29].map((along, i) => {
    const k = (p + (i * 3 + side) * 0.29) % 1;
    const x = nx ? nx * 0.515 : along;
    const z = nz ? nz * 0.515 : along;
    return k < 0.8 ? nub([x, (EDGE - 0.08) * (1 - (k / 0.8) ** 2) + 0.03, z], [0.011, 0.026, 0.011], '#8bd3f5')
      : nub([x, 0.012, z], [0.04, 0.008, 0.04], '#8bd3f5');
  }))));
}

export default {
  name: 'shelter',
  set: 'common',
  casts: true,
  frames: { e: make, drip0: () => drips(0), drip1: () => drips(0.25), drip2: () => drips(0.5), drip3: () => drips(0.75) },
  shapes: { e: make },
};
