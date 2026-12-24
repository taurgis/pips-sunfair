/** @file A little bandstand: a raised floor, six thin posts and a striped roof, with a drum and a horn waiting inside. */
import { both, cone, cyl, donut, footPoint, group, mesh, nub, postPoint, ringRim, role, rod, striped, topPoint } from '../../kit/index.js';

const TAU = Math.PI * 2;
const round = (i, r) => [Math.sin((i / 6) * TAU) * r, Math.cos((i / 6) * TAU) * r];

const stage = () => [
  cyl(0.44, 0.47, 0.16, role('base'), [0, 0.08, 0], 6),
  cyl(0.4, 0.4, 0.04, '#c98f5a', [0, 0.17, 0], 6),
  // the railing, open in front
  ...[2, 3, 4].flatMap((i) => {
    const [a, b] = [round(i, 0.4), round(i + 1, 0.4)];
    return rod([[a[0], 0.42, a[1]], [(a[0] + b[0]) / 2, 0.42, (a[1] + b[1]) / 2], [b[0], 0.42, b[1]]], 0.018, role('post'), 4);
  }),
  ...Array.from({ length: 6 }, (_, i) => rod([[round(i, 0.4)[0], 0.17, round(i, 0.4)[1]], [round(i, 0.4)[0], 1.2, round(i, 0.4)[1]]], 0.024, role('post'), 6)),
];

/** A drum on its side towards the child, and a horn on a stand. */
const band = () => [
  cyl(0.13, 0.13, 0.11, role('car1'), [0, 0, 0], 16).rotateX(Math.PI / 2).rotateY(TAU / 8).translate(0.13, 0.33, 0.03),
  cyl(0.11, 0.11, 0.125, '#fff8ea', [0, 0, 0], 16).rotateX(Math.PI / 2).rotateY(TAU / 8).translate(0.13, 0.33, 0.03),
  rod([[-0.15, 0.19, 0.08], [-0.15, 0.4, 0.08], [-0.15, 0.56, 0.08]], 0.014, '#5b7a8c', 4),
  cone(0.11, 0.2, '#ffd23e', [0, 0, 0], 14).rotateX(-Math.PI / 2 - 0.35).rotateY(TAU / 8).translate(-0.1, 0.62, 0.13),
  donut(0.055, 0.018, '#ffb02e', [-0.17, 0.56, 0.06], [0, TAU / 8, 0]),
];

const roof = () => [
  ...striped(0.62, 0.4, 1.42, role('roof1'), role('roof2'), 12),
  cyl(0.6, 0.6, 0.07, role('trim'), [0, 1.21, 0], 12),
  ...both((s) => nub([0.3 * s, 1.16, 0.3], [0.05, 0.06, 0.05], role('trim'))),
  rod([[0, 1.6, 0], [0, 1.82, 0]], 0.016, role('post'), 4),
  nub([0, 1.84, 0], [0.06, 0.06, 0.06], role('trim')),
];

const make = () =>
  group(
    mesh([...stage(), ...band(), ...roof()]),
    ringRim(0.6, 1.2, 8),
    topPoint(0, 1.9, 0, 0.3),
    ...[5, 1].map((i) => postPoint(round(i, 0.42)[0], 0.8, round(i, 0.42)[1])),
    footPoint(0.25, 0.25),
  );

export default {
  name: 'bandstand',
  set: 'common',
  casts: true,
  frames: { e: make },
};
