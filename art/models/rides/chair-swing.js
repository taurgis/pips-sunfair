/**
 * @file The chair swing (docs/rides/chair-swing.md): what stands still. A tower about a fifth as wide as the crown,
 * on a round foot with painted panels, a ring of sand that the shadows of the chairs race over, the fence and the
 * booth. The crown and the chairs are beside this one.
 */
import * as THREE from 'three';
import { floor, footPoint, frontPoint, group, mesh, nub, postPoint, rim, role, seat, topPoint } from '../../kit/index.js';
import { paintFlat } from '../../kit/colour.js';
import show, { HOOKS } from '../../../src/render/rides/chair-swing.js';
import { RIDES } from '../../../src/shared/catalog/rides/index.js';
import { around, booth } from './form.js';

const spec = RIDES['chair-swing'];
const TAU = Math.PI * 2;

const drum = (top, bottom, high, y, colour, sides = 16) =>
  paintFlat(new THREE.CylinderGeometry(top, bottom, high, sides).translate(0, y, 0), colour);

/** The sand under the flying chairs, with a painted edge. */
const sand = () => floor(mesh([
  drum(1.78, 1.78, 0.006, 0.003, role('base', 'dark'), 40),
  drum(1.68, 1.68, 0.006, 0.008, role('base'), 40),
]));

/** The foot and the tower, up into the sleeve of the crown. */
function tower() {
  const tall = HOOKS.height + 0.02;
  return mesh([
    drum(0.4, 0.44, 0.1, 0.05, role('car1'), 24),
    drum(0.34, 0.36, 0.3, 0.25, role('roof2'), 24),
    drum(0.37, 0.37, 0.05, 0.42, role('trim'), 24),
    drum(0.14, 0.18, tall - 0.42, 0.42 + (tall - 0.42) / 2, role('car2')),
    drum(0.2, 0.2, 0.05, 0.9, role('trim')),
    drum(0.19, 0.19, 0.05, tall - 0.12, role('trim')),
    ...Array.from({ length: 8 }, (_, i) => {
      const a = ((i + 0.5) / 8) * TAU;
      return nub([Math.sin(a) * 0.345, 0.26, Math.cos(a) * 0.345], [0.07, 0.11, 0.03], role(i % 2 ? 'car1' : 'trim'));
    }),
  ]);
}

/** The eight seats as the chairs hang at rest; the park reads here how its riders sit. */
const seats = () => Array.from({ length: spec.seats }, (_, n) => {
  const [x, y, height, turn] = show.carry(n, 0, 0);
  return seat(x, height, y, turn, 'sit');
});

/** Points for a theme: round the foot and at the top of the tower. */
const points = () => group(
  rim(Array.from({ length: 12 }, (_, i) => [Math.sin((i / 12) * TAU) * 0.42, 0.46, Math.cos((i / 12) * TAU) * 0.42, i / 12]), true),
  topPoint(0, HOOKS.height, 0, 0.3),
  frontPoint(0, 0.9, 0.2),
  postPoint(0.28, 0.42, 0.28),
  postPoint(-0.28, 0.42, 0.28),
  footPoint(0.3, 0.3),
  footPoint(-0.3, 0.3),
);

const still = () => group(sand(), tower(), around(spec), booth(spec), points(), ...seats());

export default { name: 'chair-swing', set: 'chair-swing', casts: true, ride: { big: 3 }, frames: { e: still } };
