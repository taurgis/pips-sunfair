/**
 * @file What stands round every ride (docs/rides/README.md, "Rules for every ride"): a step, a low fence with a
 * gate to get on and one to get off, and a booth with a friend of Pip in it who sees the seats. And that friend,
 * the model `booth-friend`. The places come from render/rides/form.js, so that nobody walks through a post.
 */
import {
  INK, at, ball, both, box, cone, cyl, fenceRun, floor, footPoint, frontPoint, group, look, mesh, nub, postPoint, rod, role, striped, topPoint,
} from '../../kit/index.js';
import { lotOf } from '../../../src/render/rides/form.js';
import { FENCE_POSTS, FENCE_RAILS, LEFT_OUT } from '../../../src/shared/shape.js';

/** A flat round step to get on the ride, `height` high. */
export const step = (radius, height = 0.08) => floor(mesh([
  cyl(radius, radius + 0.02, height, role('base', 'dark'), [0, height / 2, 0], 56),
  cyl(radius - 0.06, radius - 0.06, 0.012, role('base'), [0, height + 0.004, 0], 56),
]));

export const post = (x, z, height) => [
  cyl(0.022, 0.026, height, role('post'), [x, height / 2, z], 6),
  nub([x, height + 0.012, z], [0.03, 0.03, 0.03], role('trim')),
];

/** A run of the fence from [x0, z0] to [x1, z1]: posts and two rails, 0.35 high. */
export function fence([x0, z0], [x1, z1]) {
  const length = Math.hypot(x1 - x0, z1 - z0);
  const n = Math.max(1, Math.round(length / FENCE_POSTS));
  const parts = [];
  for (let i = 0; i <= n; i++) parts.push(...post(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n, 0.3));
  for (const y of FENCE_RAILS) parts.push(rod([[x0, y, z0], [(x0 + x1) / 2, y, (z0 + z1) / 2], [x1, y, z1]], 0.012, role('post'), 8));
  return mesh(parts);
}

/**
 * A run of fence as a shape holds it: who rides along sees it, and a picture of another side draws it from the shared
 * piece (`fence-piece`) as sharp as the baked one, told where by the run.
 */
export const run = (from, to, made = fence(from, to)) =>
  group(Object.assign(group(made), { userData: { part: LEFT_OUT } }), fenceRun(from, to));

/** A gate post: a point on the way in, a flat button on the way out, so that they differ in shape too. */
function gatePost(x, z, way) {
  const top = way === 'in'
    ? [cone(0.075, 0.13, role('roof1'), [x, 0.63, z], 8)]
    : [cyl(0.075, 0.075, 0.045, role('car1'), [x, 0.585, z], 10)];
  return [cyl(0.03, 0.034, 0.56, role('post'), [x, 0.28, z], 8), ...top];
}

/** The two posts of a gate, 0.34 apart inside, with their points for a theme. */
export function gate([x], z, way) {
  const sides = [x - 0.2, x + 0.2];
  return group(mesh(sides.flatMap((s) => gatePost(s, z, way))), ...sides.map((s) => postPoint(s, 0.46, z)));
}

/** The fence round the lot, open at the front at the two gates. The booth stands in its back right corner. */
export function around(spec) {
  const { left, right, back, front, door, exit, booth: hut } = lotOf(spec);
  const cut = (x) => Math.max(left, Math.min(right, x));
  return group(
    run([left, back], [hut[0] - 0.22, back]),
    run([right, hut[1] + 0.22], [right, front]),
    run([left, back], [left, front]),
    run([cut(exit[0] + 0.2), front], [cut(door[0] - 0.2), front]),
    gate(door, front, 'in'),
    gate(exit, front, 'out'),
  );
}

/** The booth of the one who works the ride: a counter, four posts and a little striped roof. */
export function booth(spec) {
  const { booth: [x, z], boothTurn } = lotOf(spec);
  const half = 0.19;
  const inner = group(
    mesh([
      box(half * 2, 0.24, 0.05, 0.015, role('car1'), [0, 0.12, half - 0.025]),
      box(half * 2 + 0.04, 0.035, 0.11, 0.012, role('base'), [0, 0.255, half - 0.02]),
      box(0.05, 0.24, half * 2, 0.012, role('car1', 'dark'), [half - 0.025, 0.12, 0]),
      box(0.05, 0.24, half * 2, 0.012, role('car1', 'dark'), [-half + 0.025, 0.12, 0]),
      box(half * 2, 0.34, 0.04, 0.012, role('post'), [0, 0.17, -half + 0.02]),
      ...both((s) => both((q) => cyl(0.018, 0.018, 0.78, role('post'), [(half - 0.02) * s, 0.39, (half - 0.02) * q], 6))),
      ...striped(half + 0.07, 0.2, 0.88, role('roof1'), role('roof2'), 8),
      cyl(half + 0.065, half + 0.065, 0.012, role('roof1', 'dark'), [0, 0.778, 0], 8),
      nub([0, 1.0, 0], [0.04, 0.045, 0.04], role('trim')),
    ]),
    frontPoint(0, 0.13, half + 0.01),
    footPoint(0, 0),
    topPoint(0, 1.04, 0, 0.1),
  );
  return at(inner, x, 0, z, boothTurn * Math.PI * 2);
}

/**
 * A friend of Pip who works a ride: a small mole with an apron, so that nobody takes them for a visitor. `wave`:
 * 0 both paws down, 1 and 2 a paw up, one way and the other.
 */
export function friend(wave) {
  const down = [[0.13, 0.3, 0.02], [0.17, 0.22, 0.06], [0.14, 0.16, 0.1]];
  const up = wave ? [[0.14, 0.33, 0.02], [0.2, 0.44, 0.02], [wave === 2 ? 0.25 : 0.16, 0.56, 0.03]] : down;
  return mesh([
    nub([0, 0.19, 0], [0.13, 0.19, 0.11], '#5b3a22'),
    nub([0, 0.16, 0.06], [0.095, 0.12, 0.065], '#fff8ea'),
    nub([0, 0.4, 0.01], [0.115, 0.105, 0.105], '#5b3a22'),
    nub([0, 0.375, 0.105], [0.06, 0.045, 0.05], '#e5aa89'),
    nub([0, 0.39, 0.155], [0.022, 0.018, 0.018], '#ff7a9d'),
    ...both((s) => nub([0.085 * s, 0.48, -0.01], [0.032, 0.035, 0.022], '#5b3a22')),
    ...look(0.43, 0.095, 0.045, 0.018),
    cyl(0.07, 0.085, 0.045, role('car2'), [0, 0.5, 0], 10),
    box(0.11, 0.018, 0.07, 0.008, role('car2', 'dark'), [0, 0.485, 0.055]),
    rod(up, 0.032, '#5b3a22', 8),
    rod([[-0.13, 0.3, 0.02], [-0.17, 0.22, 0.06], [-0.14, 0.16, 0.1]], 0.032, '#5b3a22', 8),
    ball(up[2], [0.04, 0.04, 0.035], '#e5aa89'),
    ball([-0.14, 0.16, 0.1], [0.04, 0.04, 0.035], '#e5aa89'),
    nub([0, 0.33, 0.085], [0.03, 0.012, 0.012], INK),
  ]);
}

/** The friend in eight directions: `d` standing, `w` and `v` waving. */
const frames = Object.fromEntries(['d', 'w', 'v'].flatMap((pose, wave) =>
  Array.from({ length: 8 }, (_, i) => [`${pose}${i}`, () => at(group(friend(wave)), 0, 0, 0, (i / 8) * Math.PI * 2)])));

export default { name: 'booth-friend', set: 'common', outline: false, frames };
