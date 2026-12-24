/** @file A stone garden lantern with a wide roof. Its windows glow in the evening. */
import { box, cone, cyl, footPoint, glowing, group, lamp, mesh, nub, topPoint } from '../../kit/index.js';

const STONE = '#b9c2c6';
const PALE = '#d3dadd';

function make() {
  const thing = group(
    mesh([
      cyl(0.19, 0.24, 0.12, '#aab6bd', [0, 0.06, 0], 6),
      cyl(0.08, 0.11, 0.38, STONE, [0, 0.31, 0], 8),
      cyl(0.2, 0.12, 0.09, PALE, [0, 0.535, 0], 6),
      box(0.22, 0.2, 0.22, 0.02, STONE, [0, 0.68, 0]),
      ...[0, 1, 2, 3].map((k) => box(0.12, 0.13, 0.02, 0.008, glowing('#ffe08a'), [0, 0, 0.113]).rotateY((k * Math.PI) / 2).translate(0, 0.68, 0)),
      cone(0.31, 0.17, '#9fb0ba', [0, 0.87, 0], 6),
      nub([0, 0.99, 0], [0.055, 0.075, 0.055], PALE),
    ]),
    lamp(0, 0.68, 0, 1),
  );
  thing.rotation.y = Math.PI / 12;
  return group(thing, topPoint(0, 1.06, 0, 0.12), footPoint(0.1, 0.1));
}

export default {
  name: 'lantern',
  set: 'common',
  frames: { e: make },
};
