/** @file A flag on a tall pole, that waves. The cloth takes the park's paint. */
import { cyl, group, mesh, nub, postPoint, role, rod, topPoint, turns } from '../../kit/index.js';

const TAU = Math.PI * 2;

/** The cloth in nine strips that grow narrower. Two soft waves run through it, away from the pole. */
function cloth(p) {
  return Array.from({ length: 9 }, (_, i) => {
    const t = (i + 0.5) / 9;
    const phase = p * TAU - t * 9;
    const x = 0.02 + t * 0.68;
    const z = Math.sin(phase) * 0.09 * t;
    const y = 1.64 + Math.sin(phase) * 0.13 * Math.sqrt(t) - 0.05 * t;
    const slope = Math.cos(phase) * 0.7 * t;
    const cloth = cyl(0.5, 0.5, 1, role(i >= 3 && i <= 5 ? 'roof2' : 'roof1'), [0, 0, 0], 4);
    const strip = mesh([cloth.rotateY(Math.PI / 4).scale(0.11, 0.38 * (1 - 0.5 * t), 0.022)]);
    strip.position.set(x, y, z);
    strip.rotation.y = slope;
    return strip;
  });
}

// `e` is the first picture of the round, so that the sheet holds it once.
const make = (p) =>
  group(
    mesh([
      cyl(0.11, 0.15, 0.1, '#b9c2c6', [0, 0.05, 0], 12),
      rod([[0, 0, 0], [0, 1, 0], [0, 1.88, 0]], 0.028, role('post'), 6),
      nub([0, 1.93, 0], [0.055, 0.055, 0.055], role('trim')),
    ]),
    // turned so that its broad side is seen from the south
    group(...cloth(p)).rotateY(Math.PI / 7),
    postPoint(0, 1.2, 0),
    topPoint(0, 1.95, 0, 0.1),
  );

export default {
  name: 'flag',
  set: 'common',
  frames: { e: () => make(0), ...turns(3, make) },
};
