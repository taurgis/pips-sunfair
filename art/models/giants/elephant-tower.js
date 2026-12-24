/**
 * @file What stands still beside the elephant: the tower with its stairs up to the basket, a lantern beside every
 * flight, and on her other side the slide back down (docs/rides/elephant.md). It does not move, so you always know
 * where to get on. Measures of the ride: render/rides/elephant.js.
 */
import { both, box, cone, cyl, floor, glowing, group, lamp, mesh, nub, postPoint, rod, role, topPoint, tube } from '../../kit/index.js';
import { SLIDE, TOWER } from '../../../src/render/rides/elephant.js';

const WOOD = '#c98a4b';
const DARK = '#8a5a32';
const EDGE = '#ffd35c';

const lantern = (x, y, z) => [
  cyl(0.02, 0.022, 0.5, DARK, [x, y + 0.25, z], 6),
  box(0.14, 0.16, 0.14, 0.04, glowing('#ffe08a'), [x, y + 0.57, z]),
  cone(0.12, 0.1, role('roof1'), [x, y + 0.7, z], 8),
];

/** The tower and the stairs. In the model x is the x of the ride and z its y. */
export function tower() {
  const { x, foot, top, back, floor: high, half } = TOWER;
  const steps = 12;
  const deep = (top - back);
  const middle = (top + back) / 2;
  const at = (u) => [foot + (top - foot) * u, high * u];
  const stairs = Array.from({ length: steps }, (_, i) => {
    const [z, y] = at((i + 0.5) / steps);
    return [box(half * 2, 0.07, 0.3, 0.02, i % 2 ? WOOD : DARK, [x, y + 0.03, z])];
  });
  const rails = both((s) => [
    rod([[x + half * s, 0.42, foot], [x + half * s, high / 2 + 0.42, (foot + top) / 2], [x + half * s, high + 0.42, top]], 0.035, EDGE, 6),
    rod([[x + half * s, 0.02, foot], [x + half * s, high / 2, (foot + top) / 2], [x + half * s, high, top]], 0.05, DARK, 6),
    ...[0, 0.25, 0.5, 0.75, 1].map((u) => cyl(0.028, 0.028, 0.42, DARK, [x + half * s, at(u)[1] + 0.21, at(u)[0]], 6)),
    /* One post under the middle of the stairs. */
    cyl(0.05, 0.06, at(0.6)[1], DARK, [x + half * s, at(0.6)[1] / 2, at(0.6)[0]], 8),
  ]);
  const legs = [[x - half, top], [x + half, top], [x - half, back], [x + half, back]];
  const house = [
    box(half * 2 + 0.08, 0.1, deep + 0.08, 0.03, WOOD, [x, high - 0.06, middle]),
    ...legs.map(([u, v]) => cyl(0.06, 0.075, high + 0.95, WOOD, [u, (high + 0.95) / 2, v], 8)),
    ...both((s) => rod([[x - half * s, 0.3, back], [x, high / 2, back], [x + half * s, high - 0.3, back]], 0.03, DARK, 4)),
    rod([[x - half, high + 0.45, back], [x, high + 0.45, back], [x + half, high + 0.45, back]], 0.035, EDGE, 4),
    rod([[x + half, high + 0.45, back], [x + half, high + 0.45, middle], [x + half, high + 0.45, top]], 0.035, EDGE, 4),
    cone(half + 0.28, 0.5, role('roof1'), [x, high + 1.2, middle], 8),
    nub([x, high + 1.48, middle], [0.06, 0.07, 0.06], EDGE),
  ];
  const lights = [...lantern(x + half + 0.06, 0, foot), ...lantern(x + half + 0.04, at(0.5)[1], at(0.5)[0])];
  return group(
    mesh([...stairs.flat(), ...rails, ...house, ...lights]),
    floor(mesh([box(half * 2 + 0.06, 0.04, 0.3, 0.02, role('base'), [x, 0.02, foot + 0.16])])),
    lamp(x + half + 0.06, 0.57, foot, 0.8),
    postPoint(x + half, high + 0.5, back),
    postPoint(x - half, high + 0.5, back),
    topPoint(x, high + 1.55, middle, 0.2),
  );
}

/** The slide down her other side: a trough with raised edges on two pairs of legs. */
export function slide() {
  const line = SLIDE.map(([x, z, y]) => [x, y, z]);
  const trough = (dx, dy, r, colour) => tube({
    path: line.map(([x, y, z]) => [x + dx, y + dy, z]),
    steps: 40, ring: 8, radius: () => r, color: (t, th, c) => c.set(typeof colour === 'string' ? colour : colour.hex),
  });
  const bed = [-0.12, -0.04, 0.04, 0.12].map((dx) => trough(dx, -0.05, 0.055, role('car2')));
  const sides = [-0.2, 0.2].map((dx) => trough(dx, 0.06, 0.06, EDGE));
  const legs = [line[1], line[2], line[3]].flatMap(([x, y, z]) => both((s) =>
    cyl(0.035, 0.045, y - 0.1, role('post'), [x + 0.18 * s, (y - 0.1) / 2, z], 8)));
  return group(mesh([...bed, ...sides, ...legs]), postPoint(line[2][0] - 0.2, line[2][1] + 0.2, line[2][2]));
}
