/**
 * @file The swing boat (docs/rides/swing-boat.md): what stands still. Two A-shaped frames with the axle across them,
 * the tyre that pushes and brakes under the keel, a painted patch of sea, a step on both sides of the boat, the fence
 * and the booth. The boat itself is beside this one.
 */
import * as THREE from 'three';
import {
  ball, box, floor, footPoint, frontPoint, glowing, group, mesh, nub, postPoint, rim, rod, role, topPoint,
} from '../../kit/index.js';
import { paintFlat } from '../../kit/colour.js';
import { AXLE, LEG, STEP } from '../../../src/render/rides/swing-boat.js';
import { RIDES } from '../../../src/shared/catalog/rides/index.js';
import { facesOf } from './faces.js';
import { around, booth } from './form.js';

const spec = RIDES['swing-boat'];
const BULB = glowing('#ffe06b');

/** How far along a leg lies at the share `t` of the way from its foot to the axle. */
const leg = (s, t) => [LEG.foot * s * (1 - t), AXLE * t];

/** One A-shaped frame: two thick legs, a brace low enough to see under, a foot for each and lamps up the front. */
function frame(z) {
  const out = Math.sign(z);
  return [-1, 1].flatMap((s) => [
    rod([[LEG.foot * s, 0.03, z], [...leg(s, 0.5), z], [...leg(s, 1), z]], LEG.r, role('trim'), 8),
    nub([LEG.foot * s, 0.04, z], [0.11, 0.055, 0.09], role('trim', 'dark')),
    ...[0.2, 0.36, 0.52, 0.68, 0.84].map((t) => ball([...leg(s, t), z + out * (LEG.r + 0.006)], [0.028, 0.028, 0.024], BULB, { seg: [6, 4] })),
  ]);
}

function axle() {
  const end = LEG.depth + 0.07;
  return [
    paintFlat(new THREE.CylinderGeometry(0.06, 0.06, end * 2, 12).rotateX(Math.PI / 2).translate(0, AXLE, 0), '#d3dadd'),
    ...[-1, 1].flatMap((s) => medallion(s * (LEG.depth + 0.1), s)),
    ...[-0.55, 0, 0.55].flatMap(pennant),
    ...[-0.78, -0.28, 0.28, 0.78].map((z) => ball([0, AXLE + 0.085, z], [0.038, 0.038, 0.038], BULB, { seg: [8, 6] })),
  ];
}

/** A round sign with a scalloped edge where the legs meet, on the outside of each frame. */
function medallion(z, out) {
  const disc = (r, deep, colour) => paintFlat(new THREE.CylinderGeometry(r, r, deep, 20).rotateX(Math.PI / 2).translate(0, AXLE, z), colour);
  const scallops = Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2;
    return nub([Math.cos(a) * 0.165, AXLE + Math.sin(a) * 0.165, z], [0.055, 0.055, 0.03], role('trim'));
  });
  const boss = nub([0, AXLE, z + out * 0.045], [0.045, 0.045, 0.03], role('roof1'));
  return [disc(0.165, 0.05, role('roof1')), ...scallops, disc(0.085, 0.075, role('roof2')), boss];
}

/** A little flag on a stick on top of the crossbeam. */
function pennant(z, i) {
  const top = AXLE + 0.42;
  const colour = role(i === 1 ? 'roof2' : 'roof1');
  // Two flags on one stick, crossed, so that it flies from wherever one looks.
  const flag = (dx, dz) => {
    const corners = [[0, top, z], [0, top - 0.14, z], [dx, top - 0.07, z + dz]];
    const out = [dz, 0, -dx];
    return facesOf([[corners, out], [[...corners].reverse(), out.map((v) => -v)]], colour);
  };
  return [rod([[0, AXLE + 0.05, z], [0, top, z]], 0.013, role('post'), 6), flag(0.22, 0), flag(0, 0.14)];
}

/** The tyre under the keel, on its box: it pushes at every pass and brakes at the end. */
function drive() {
  return [
    box(0.5, 0.08, 0.34, 0.012, '#8aa4ba', [0, 0.04, 0]),
    paintFlat(new THREE.CylinderGeometry(0.14, 0.14, 0.16, 16).rotateX(Math.PI / 2).translate(0, 0.19, 0), '#415263'),
    paintFlat(new THREE.CylinderGeometry(0.055, 0.055, 0.18, 10).rotateX(Math.PI / 2).translate(0, 0.19, 0), '#d3dadd'),
  ];
}

/** A patch of painted sea under the boat, with a few crests. */
function sea() {
  const flat = (rx, rz, y, colour) => paintFlat(new THREE.CylinderGeometry(1, 1, 0.006, 32).scale(rx, 1, rz).translate(0, y, 0), colour);
  return floor(mesh([
    flat(1.55, 0.42, 0.003, '#8fdcf2'),
    flat(1.3, 0.3, 0.008, '#5fb7e8'),
    ...[[-1.0, 0.1], [-0.62, -0.14], [0.58, 0.13], [0.98, -0.08]].map(([x, z]) => rod(
      [[x - 0.14, 0.016, z], [x - 0.04, 0.016, z - 0.05], [x + 0.06, 0.016, z + 0.01]], 0.012, '#f2f8fc', 6,
    )),
  ]));
}

/** A step along each side of the boat to climb in from. */
function steps() {
  const { height, inner, outer, x } = STEP;
  const mid = (inner + outer) / 2;
  const deep = outer - inner;
  return floor(mesh([-1, 1].flatMap((side) => [
    box(x * 2, 0.045, deep, 0.01, role('base'), [0, height - 0.022, side * mid]),
    box(x * 2 - 0.05, height - 0.045, deep - 0.08, 0.01, role('car2'), [0, (height - 0.045) / 2, side * mid]),
  ])));
}

/** Points for a theme: along the front frame, on its legs and at the top. */
function points() {
  const front = LEG.depth + LEG.r + 0.02;
  const outline = [leg(-1, 0.1), leg(-1, 0.4), leg(-1, 0.7), [0, AXLE], leg(1, 0.7), leg(1, 0.4), leg(1, 0.1)];
  return group(
    rim(outline.map(([x, h]) => [x, h, front, 0])),
    topPoint(0, AXLE + 0.14, LEG.depth, 0.3),
    frontPoint(0, AXLE, front + 0.04),
    postPoint(leg(1, 0.3)[0], leg(1, 0.3)[1], front),
    postPoint(leg(-1, 0.3)[0], leg(-1, 0.3)[1], front),
    footPoint(LEG.foot, LEG.depth),
    footPoint(-LEG.foot, LEG.depth),
  );
}

function still() {
  return group(
    sea(),
    steps(),
    mesh([...drive(), ...frame(LEG.depth), ...frame(-LEG.depth), ...axle()]),
    around(spec),
    booth(spec),
    points(),
  );
}

export default { name: 'swing-boat', set: 'swing-boat', casts: true, ride: { big: 3 }, frames: { e: still } };
