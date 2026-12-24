/**
 * @file What stands still of the caterpillar train (docs/rides/caterpillar-train.md): the rails on their sleepers and
 * a bed of gravel, the station with its ramps, a garden inside the oval, one big bent leaf that the train goes under,
 * the fence with its two gates and the booth. The measures are those of render/rides/caterpillar-track.js.
 */
import {
  ball, both, box, cyl, floor, footPoint, frontPoint, group, mesh, nub, rim, rod, role, topPoint, tube,
} from '../../kit/index.js';
import { around, booth } from './form.js';
import { skin } from './caterpillar-shapes.js';
import { lotOf } from '../../../src/render/rides/form.js';
import { LENGTH, RAIL, trackAt } from '../../../src/render/rides/caterpillar-track.js';
import { PLATFORM, tunnel } from '../../../src/render/rides/caterpillar-shape.js';
import { ENTRY_AT, PATH, boardsAt } from '../../../src/render/rides/caterpillar-boarding.js';
import spec from '../../../src/shared/catalog/rides/caterpillar-train.js';

const lot = lotOf(spec);
const WOOD = '#c98f5a';
const GRAVEL = '#e9dcc3';
const STEEL = '#9fb0ba';

/** A band beside the track from `a` to `b`, between `inner` and `outer` to the side. It looks up. */
function band(a, b, inner, outer, colour) {
  const n = Math.ceil((b - a) / 0.12);
  const rows = [inner, outer].map((d) => Array.from({ length: n + 1 }, (_, i) => {
    const s = a + ((b - a) * i) / n;
    const p = trackAt(s, d);
    return [p[0], p[3], p[1]];
  }));
  return skin(rows, colour);
}

const loop = (d, y) => Array.from({ length: 101 }, (_, i) => {
  const p = trackAt((i / 100) * LENGTH, d);
  return [p[0], y + p[3], p[1]];
});

function track() {
  const sleepers = Array.from({ length: 44 }, (_, i) => {
    const p = trackAt((i / 44) * LENGTH);
    return box(0.36, 0.035, 0.085, 0.012, WOOD, [0, 0, 0]).rotateY(p[2] * Math.PI * 2).translate(p[0], 0.032 + p[3], p[1]);
  });
  const rails = [-RAIL, RAIL].map((d) => tube({
    path: loop(d, 0.068), steps: 200, ring: 6, radius: () => 0.022, color: (t, th, out) => out.set(STEEL),
  }));
  // where the track goes over the hump it stands on posts
  const posts = Array.from({ length: 44 }, (_, i) => trackAt((i / 44) * LENGTH)).filter((p) => p[3] > 0.04)
    .flatMap((p) => [-RAIL, RAIL].map((d) => {
      const q = [p[0] - Math.cos(p[2] * Math.PI * 2) * d, p[1] + Math.sin(p[2] * Math.PI * 2) * d];
      return cyl(0.02, 0.025, p[3] + 0.01, WOOD, [q[0], (p[3] + 0.01) / 2, q[1]], 6);
    }));
  const bed = flat(band(0, LENGTH, -0.24, 0.24, GRAVEL), 0.012);
  return [floor(mesh([bed])), mesh([...sleepers, ...rails, ...posts])];
}

/** Lays a band flat on the ground, also where the track above it rises. */
function flat(geometry, y) {
  const at = geometry.attributes.position;
  for (let i = 0; i < at.count; i++) at.setY(i, y);
  geometry.computeVertexNormals();
  return geometry;
}

/** Kept inside the fence. */
const inLot = (x, z) => [Math.max(lot.left + 0.02, Math.min(lot.right - 0.02, x)), Math.min(lot.front - 0.04, z)];

/** A ramp from the ground at `from` up to the platform at `to`. */
function ramp(from, to) {
  const dx = to[0] - from[0];
  const dz = to[1] - from[1];
  const length = Math.hypot(dx, dz);
  const [sx, sz] = [(-dz / length) * 0.17, (dx / length) * 0.17];
  const row = (side) => [[from[0] + sx * side, 0.015, from[1] + sz * side], [to[0] + sx * side, PLATFORM, to[1] + sz * side]];
  const wall = (side) => [row(side).map(([x, , z]) => [x, 0, z]), row(side)];
  // the walls are seen from both sides, whichever way the ramp runs
  const walls = [-1, 1].flatMap((side) => [skin(wall(side), role('base', 'dark')), skin(wall(side).reverse(), role('base', 'dark'))]);
  return [skin([row(-1), row(1)], role('base')), ...walls];
}

/** The platform along the front of the train, level with the floor of the wagons, with a ramp at both ends. */
function station() {
  const [from, to] = [0.35, 4.15];
  const edgeAt = (d) => {
    const n = Math.ceil((to - from) / 0.12);
    return Array.from({ length: n + 1 }, (_, i) => {
      const p = trackAt(from + ((to - from) * i) / n, d);
      return inLot(p[0], p[1]);
    });
  };
  const [inner, outer] = [edgeAt(0.375), edgeAt(0.67)];
  const at = (row, y) => row.map(([x, z]) => [x, y, z]);
  const enter = trackAt(ENTRY_AT, PATH);
  const leave = trackAt(boardsAt(0), PATH);
  return [
    floor(mesh([
      skin([at(inner, PLATFORM), at(outer, PLATFORM)], role('base')),
      skin([at(outer, PLATFORM), at(outer, 0)], role('base', 'dark')),
      skin([at(inner, 0), at(inner, PLATFORM)], role('base', 'dark')),
      ...ramp(lot.door, [enter[0], enter[1]]),
      ...ramp(lot.exit, [leave[0], leave[1]]),
    ])),
    mesh([
      rod(at(outer, PLATFORM + 0.004), 0.016, role('trim'), 30),
      rod(at(inner, PLATFORM + 0.004), 0.016, role('trim'), 30),
    ]),
  ];
}

const toadstool = (x, z, size, colour) => [
  cyl(0.06 * size, 0.09 * size, 0.3 * size, '#fff3dc', [x, 0.15 * size, z], 12),
  ball([x, 0.33 * size, z], [0.25 * size, 0.15 * size, 0.25 * size], colour, { seg: [18, 12] }),
  nub([x, 0.475 * size, z], [0.06 * size, 0.025 * size, 0.06 * size], '#ffffff'),
  ...[0, 1, 2, 3, 4].map((i) => {
    const a = i * 1.26 + 0.4;
    return nub([x + Math.sin(a) * 0.18 * size, 0.41 * size, z + Math.cos(a) * 0.18 * size], [0.04 * size, 0.03 * size, 0.04 * size], '#ffffff');
  }),
];

const flower = (x, z, colour = role('bloom')) => [
  rod([[x, 0, z], [x, 0.07, z], [x, 0.13, z]], 0.01, role('leaf', 'dark'), 4),
  ...[0, 1, 2, 3, 4].map((i) => nub([x + Math.sin(i * 1.26) * 0.035, 0.135, z + Math.cos(i * 1.26) * 0.035], [0.028, 0.016, 0.028], colour)),
  nub([x, 0.145, z], [0.022, 0.018, 0.022], '#ffd23e'),
];

const bush = (x, z, r) => [
  ball([x, r * 0.75, z], [r, r * 0.9, r], role('leaf'), { seg: [12, 9] }),
  ball([x + r * 0.7, r * 0.5, z + r * 0.3], [r * 0.65, r * 0.6, r * 0.65], role('leaf', 'light')),
  ball([x - r * 0.7, r * 0.45, z - r * 0.2], [r * 0.6, r * 0.55, r * 0.6], role('leaf', 'dark')),
];

/** The middle: something to look at from the wagons. */
const garden = () => mesh([
  ...toadstool(-0.2, -0.14, 1.05, '#ff6a55'),
  ...toadstool(0.36, -0.22, 0.72, '#ffb52e'),
  ...toadstool(0.14, 0.14, 0.48, '#ff6a55'),
  ...bush(-1.15, -0.32, 0.17),
  ...bush(1.2, -0.05, 0.14),
  ...[[-0.75, 0.2], [-0.55, -0.55], [0.75, 0.18], [0.95, -0.45], [-1.25, 0.14], [0.05, -0.55]].flatMap(([x, z]) => flower(x, z)),
  ...[[-0.62, 0.02], [0.66, -0.06], [-0.3, 0.3]].flatMap(([x, z]) => flower(x, z, '#ffffff')),
  nub([-0.85, 0.05, -0.15], [0.12, 0.08, 0.1], '#aab6bd'),
  nub([-0.7, 0.035, -0.08], [0.07, 0.05, 0.06], '#c8d0e2'),
  nub([0.85, 0.045, -0.2], [0.09, 0.07, 0.09], '#aab6bd'),
]);

/**
 * One big leaf bent over the back of the track: its stem in the ground behind, its pointed tip in the ground inside, a
 * pale midrib and veins over the top and bites out of its front edge.
 */
function leaf() {
  const t = tunnel();
  const N = 40;
  const us = Array.from({ length: N + 1 }, (_, i) => i / N);
  /** Across the leaf, `u` from the stem (0) to the tip (1): how far out and how high. */
  const spine = (u) => {
    const aside = t.half * Math.cos(Math.PI * u);
    return { z: t.middle - aside, y: t.arch(Math.abs(aside) * 0.999) };
  };
  const half = (u) => t.halfLength * (0.1 + 0.9 * Math.sin(Math.PI * u) ** 0.45);
  const bite = (u, at, size) => size * Math.sqrt(Math.max(0, 1 - ((u - at) / 0.065) ** 2));
  const front = (u) => half(u) - bite(u, 0.3, 0.15) - bite(u, 0.37, 0.13) - bite(u, 0.66, 0.11);
  const at = (u, w, up) => {
    const { y, z } = spine(u);
    return [t.x + w, y + up, z];
  };
  const rows = [us.map((u) => at(u, front(u), -0.04)), us.map((u) => at(u, 0, 0)), us.map((u) => at(u, -half(u), -0.04))];
  const veins = [0.16, 0.3, 0.44, 0.58, 0.72].flatMap((u) => both((s) => {
    const reach = (s > 0 ? front(u + 0.1) : half(u + 0.1)) * 0.85;
    return rod([at(u, 0, 0.012), at(u + 0.06, s * reach * 0.55, 0), at(u + 0.1, s * reach, -0.02)], 0.011, '#c9ecab', 8);
  }));
  const stem = [at(0, 0, 0.02), [t.x - 0.02, 0.05, t.middle - t.half - 0.02], [t.x - 0.08, 0.02, t.middle - t.half + 0.02]];
  return group(
    mesh([
      skin(rows, role('leaf')),
      skin([...rows].reverse(), role('leaf', 'dark')),
      rod(rows[0], 0.014, role('leaf', 'dark'), 60),
      rod(rows[2], 0.014, role('leaf', 'dark'), 60),
      rod(us.map((u) => at(u, 0, 0.012)), 0.026, '#c9ecab', 40),
      rod(stem, 0.035, role('leaf', 'dark'), 8),
      ...veins,
    ]),
    rim(us.filter((_, i) => i % 5 === 0).map((u) => {
      const [x, y, z] = at(u, half(u), -0.08);
      return [x, y, z];
    })),
    frontPoint(t.x, t.clear, t.middle + 0.05),
    topPoint(t.x, t.clear + 0.04, t.middle, 0.2),
  );
}

export default {
  name: 'caterpillar-train',
  set: 'meadow',
  casts: true,
  ride: { big: 6 },
  frames: {
    e: () => group(
      ...track(), ...station(), garden(), leaf(), around(spec), booth(spec),
      footPoint(-1.25, -0.3), footPoint(1.2, 0.05), footPoint(-0.3, -0.1),
    ),
  },
};
