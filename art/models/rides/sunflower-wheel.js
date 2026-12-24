/**
 * @file The sunflower wheel (docs/rides/sunflower-wheel.md): what stands still. Two green rings side by side, which
 * look the same however far the wheel has turned, the axle on two A-shaped supports outside them, the deck with
 * steps on both sides, a railing, the fence and the booth. What turns and hangs is in the files beside this one.
 */
import * as THREE from 'three';
import {
  ball, box, cyl, floor, footPoint, frontPoint, glowing, group, mesh, nub, postPoint, rim, rod, role, topPoint,
} from '../../kit/index.js';
import { paintFlat } from '../../kit/colour.js';
import { AXLE, DECK, LEG, R, RING, Y } from '../../../src/render/rides/sunflower-wheel.js';
import { RIDES } from '../../../src/shared/catalog/rides/index.js';
import { around, booth } from './form.js';

const TAU = Math.PI * 2;
const spec = RIDES['sunflower-wheel'];

/** One of the two rings, with a row of little lamps round its outer side, clear of the gondolas that pass inside. */
function ring(z) {
  const list = [paintFlat(new THREE.TorusGeometry(R, 0.045, 6, 48).translate(0, AXLE, z), role('leaf'))];
  for (let i = 0; i < 24; i++) {
    const a = ((i + 0.5) / 24) * TAU;
    list.push(ball([Math.sin(a) * (R + 0.055), AXLE + Math.cos(a) * (R + 0.055), z], [0.055, 0.055, 0.045], glowing('#ffe06b'), { seg: [6, 4] }));
  }
  return list;
}

/** The two legs of one support, with a leaf each high up on the outer side. */
function support(z) {
  return [-1, 1].flatMap((s) => [
    rod([[LEG.foot * s, 0.03, z], [((LEG.foot + LEG.top) / 2) * s, AXLE / 2, z], [LEG.top * s, AXLE, z]], LEG.r, role('leaf', 'light'), 6),
    nub([LEG.foot * s, 0.035, z], [0.13, 0.05, 0.11], role('leaf', 'dark')),
    nub([0.66 * s, 1.55, z + 0.02], [0.24, 0.07, 0.03], role('leaf', 'light'), [0, 0, 0.6 * s]),
  ]);
}

function axle() {
  const end = LEG.depth + 0.07;
  return [
    paintFlat(new THREE.CylinderGeometry(0.075, 0.075, end * 2, 12).rotateX(Math.PI / 2).translate(0, AXLE, Y), role('trim')),
    nub([0, AXLE, Y + end + 0.01], [0.11, 0.11, 0.05], role('trim')),
    nub([0, AXLE, Y - end - 0.01], [0.11, 0.11, 0.05], role('trim')),
  ];
}

/** The wooden deck on a painted skirt, two steps at each end, and a railing along the back. */
function deck() {
  const { height, x, back, front, stepEnd } = DECK;
  const mid = (back + front) / 2;
  const deep = front - back;
  const step = (stepEnd - x) / 2;
  const planks = [
    box(x * 2, 0.06, deep, 0.012, role('base'), [0, height - 0.03, mid]),
    box(x * 2 - 0.04, height - 0.06, deep - 0.04, 0.012, role('car2'), [0, (height - 0.06) / 2, mid]),
    ...Array.from({ length: 9 }, (_, i) => box(0.05, height - 0.1, 0.02, 0.006, role('post'), [(i - 4) * 0.22, (height - 0.06) / 2, front - 0.01])),
    ...[-1, 1].flatMap((s) => [1, 2].map((n) => box(step, height - (height / 3) * n, deep - 0.08, 0.01, role('base', 'dark'), [
      s * (x + step * (n - 0.5)), (height - (height / 3) * n) / 2, mid,
    ]))),
  ];
  return floor(mesh(planks));
}

function railing() {
  const z = DECK.back + 0.035;
  const top = DECK.height + 0.27;
  return mesh([
    ...Array.from({ length: 7 }, (_, i) => cyl(0.018, 0.018, 0.27, role('post'), [(i - 3) * 0.32, DECK.height + 0.135, z], 6)),
    rod([[-0.98, top, z], [0, top, z], [0.98, top, z]], 0.02, role('post'), 6),
  ]);
}

/** Points for a theme. In the evening the bulbs glow and the painter lights the ride. */
function points() {
  const front = Y + RING;
  const circle = Array.from({ length: 17 }, (_, i) => {
    const a = (i / 16) * TAU;
    return [Math.sin(a) * R, AXLE + Math.cos(a) * R, front + 0.07, 0];
  });
  return group(
    rim(circle),
    topPoint(0, AXLE + R + 0.06, front, 0.4),
    frontPoint(0, AXLE, Y + LEG.depth + 0.14),
    postPoint(0.66, 1.3, Y + LEG.depth + LEG.r),
    postPoint(-0.66, 1.3, Y + LEG.depth + LEG.r),
    footPoint(LEG.foot, Y + LEG.depth),
    footPoint(-LEG.foot, Y + LEG.depth),
  );
}

function still() {
  return group(
    deck(),
    railing(),
    mesh([...ring(Y + RING), ...ring(Y - RING), ...support(Y + LEG.depth), ...support(Y - LEG.depth), ...axle()]),
    around(spec),
    booth(spec),
    points(),
  );
}

export default { name: 'sunflower-wheel', set: 'garden', casts: true, ride: { big: 3 }, frames: { e: still } };
