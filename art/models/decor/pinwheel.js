/** @file Three pinwheels on sticks, that turn in the wind. They take the park's paint. */
import { cone, cyl, group, mesh, nub, role, rod, turns } from '../../kit/index.js';

const TAU = Math.PI * 2;

/** Four blades round a knob, turned by `p` of a quarter turn, facing the child. */
function wheel([x, y, z], r, name, p) {
  const blades = [0, 1, 2, 3].map((k) =>
    cone(r * 0.5, r, role(name, k % 2 ? 'light' : 'base'), [0, 0, 0], 3)
      .scale(1, 1, 0.16)
      .rotateZ(Math.PI)
      .translate(r * 0.18, r * 0.5, 0)
      .rotateZ(((k + p) * TAU) / 4));
  const face = group(mesh([...blades, nub([0, 0, 0.04], [0.028, 0.028, 0.028], '#ffffff')]));
  face.position.set(x, y, z);
  face.rotation.y = TAU / 8;
  return face;
}

const WHEELS = [[[-0.1, 0.92, -0.1], 0.2, 'roof1'], [[0.2, 0.66, -0.14], 0.17, 'car1'], [[-0.14, 0.55, 0.19], 0.15, 'trim']];

const make = (p) =>
  group(
    mesh([
      cyl(0.2, 0.22, 0.05, '#94643f', [0, 0.025, 0], 10),
      ...WHEELS.map(([[x, y, z]]) => rod([[x * 0.6, 0, z * 0.6], [x * 0.85, y * 0.55, z * 0.85], [x - 0.02, y, z - 0.02]], 0.016, role('post'), 6)),
    ]),
    ...WHEELS.map(([at, r, name], i) => wheel(at, r, name, p + i * 0.3)),
  );

export default {
  name: 'pinwheel',
  set: 'common',
  frames: { e: () => make(0), ...turns(3, make) },
};
