/**
 * @file What stands still of the Sun Clock (docs/rides/sun-clock.md): the tree, the house with its roof, the dial with
 * the sun's rays, the balcony, the dark of the doors and of the bird's window, the two landings, the fence with its
 * gates and the booth. What moves is in sun-clock-parts.js; the measures are those of render/rides/sun-clock-shape.js.
 */
import {
  INK, at, ball, both, box, cone, cyl, donut, floor, footPoint, frontPoint, group, lamp, mesh, nub, paintFlat, postPoint, rim, rod, role, topPoint,
} from '../../kit/index.js';
import { LatheGeometry, Vector2 } from 'three';
import { around, booth } from './form.js';
import {
  BALCONY, BIRD, CABINS, DIAL, DOORS, EAVE, HOUSE, LANDING, PORCH, RIDGE, ROOF_HALF, WHEEL, porchEdge,
} from '../../../src/render/rides/sun-clock-shape.js';
import spec from '../../../src/shared/catalog/rides/sun-clock.js';

const TAU = Math.PI * 2;
const TRUNK = '#a8744d';
const BARK = '#8a5a34';
const WALL = '#c98a52';
const PLANK = '#b0743f';
const BEAM = '#7a4a2a';
const DARK = '#4a3226';

/** The house's body: half as wide, from and to the front and back, and its floor and ceiling. */
const BODY = { half: 1.2, back: -0.6, front: 0.5, floor: 3.75, top: 6.0 };
const ROOF = { back: -0.82, front: 0.82 };
const SLOPE = (RIDGE - EAVE) / ROOF_HALF;

const leaf = (x, y, z, angle, size = 1, tone = 'base') =>
  ball([x, y, z], [0.12 * size, 0.23 * size, 0.06 * size], role('leaf', tone), { seg: [8, 6], rot: [0, 0, angle] });

/** A round crown of leaves: balls of three greens, `r` across the whole. */
const crown = (x, y, z, r) => [[0, 0, 0, 0.62, 'base'], [-0.45, -0.1, 0.1, 0.48, 'dark'], [0.45, -0.05, -0.05, 0.5, 'base'], [0.1, 0.38, 0, 0.5, 'light'],
  [-0.2, 0.22, 0.3, 0.42, 'light'], [0.22, -0.3, 0.22, 0.4, 'dark'], [0, 0, -0.4, 0.45, 'dark']]
  .map(([dx, dy, dz, size, tone]) => ball([x + dx * r, y + dy * r, z + dz * r], [size * r, size * r * 0.85, size * r], role('leaf', tone), { seg: [10, 7] }));

/** A thick branch along points, thinner to its end. */
const bough = (path, r) => [rod(path, r, TRUNK, 8), rod(path.slice(1), r * 0.6, TRUNK, 6)];

/** The crowns behind and beside the roof, out of the way of the cabins, and the boughs that carry them. */
const boughs = () => [
  ...bough([[-0.2, 3.0, -0.2], [-0.85, 4.4, -0.8], [-1.45, 5.8, -1.1], [-1.5, 6.5, -1.1]], 0.17),
  ...bough([[0.2, 2.7, -0.2], [0.7, 4.2, -0.85], [1.15, 5.7, -1.1], [1.2, 6.4, -1.1]], 0.16),
  ...bough([[0, 3.3, -0.25], [0, 4.6, -0.95], [-0.1, 6.2, -1.3], [-0.1, 6.95, -1.3]], 0.18),
  ...crown(-1.45, 6.55, -1.1, 0.62), ...crown(1.2, 6.45, -1.1, 0.62), ...crown(-0.1, 6.55, -1.3, 0.76),
];

/** The trunk with its roots, the boughs, and the two braces that hold the balcony. */
function tree() {
  const roots = Array.from({ length: 7 }, (_, i) => {
    const a = (i / 7) * TAU + 0.35;
    const [s, c] = [Math.sin(a), Math.cos(a)];
    const reach = i % 2 ? 0.82 : 0.98;
    return rod([[s * 0.28, 0.62, c * 0.28], [s * 0.55, 0.14, c * 0.55], [s * reach, 0.03, c * reach]], 0.13, TRUNK, 7);
  });
  const bark = Array.from({ length: 7 }, (_, i) => {
    const a = i * 0.9 - 2.4;
    return rod([[Math.sin(a) * 0.47, 0.5 + (i % 3) * 0.4, Math.cos(a) * 0.47], [Math.sin(a) * 0.4, 1.6 + (i % 3) * 0.5,
      Math.cos(a) * 0.4]], 0.035, BARK, 4);
  });
  return mesh([
    cyl(0.4, 0.57, 1.2, TRUNK, [0, 0.6, 0], 18),
    cyl(0.36, 0.4, 2.6, TRUNK, [0, 2.45, 0], 18),
    ...roots,
    ...bark,
    ...boughs(),
    ...both((s) => rod([[s * 0.3, 3.0, 0.2], [s * 0.7, 3.5, 0.6], [s * 0.85, BALCONY - 0.1, 0.9]], 0.07, TRUNK, 6)),
    leaf(-0.48, 2.5, 0.1, 1.1, 0.9), leaf(0.45, 1.75, -0.05, -1.0, 0.9, 'dark'), leaf(-0.45, 1.25, 0.25, 0.9, 0.8, 'light'),
  ]);
}

/** A slab of roof from the ridge down to the eave on side `s`, between `z0` and `z1`. */
function slab(s, z0, z1, colour) {
  const length = Math.hypot(ROOF_HALF, RIDGE - EAVE);
  return box(length + 0.04, 0.16, z1 - z0, 0.04, colour, [0, 0, 0])
    .rotateZ(-s * Math.atan(SLOPE)).translate(s * ROOF_HALF / 2, (RIDGE + EAVE) / 2 - 0.08, (z0 + z1) / 2);
}

function roof() {
  const stripes = 6;
  const wide = (ROOF.front - ROOF.back) / stripes;
  const slabs = [-1, 1].flatMap((s) => Array.from({ length: stripes }, (_, i) =>
    slab(s, ROOF.back + i * wide, ROOF.back + (i + 1) * wide - 0.01, i % 2 ? role('roof1', 'dark') : role('roof1'))));
  const garland = [-1, 1].flatMap((s) => Array.from({ length: 7 }, (_, i) => {
    const x = s * (0.2 + i * 0.3);
    return leaf(x, RIDGE - Math.abs(x) * SLOPE - 0.19, ROOF.front - 0.02, s * (1.1 + (i % 2) * 0.5), 0.75, i % 2 ? 'light' : 'base');
  }));
  return group(
    mesh([
      ...slabs,
      box(0.17, 0.17, ROOF.front - ROOF.back + 0.1, 0.06, role('trim'), [0, RIDGE - 0.09, 0]),
      ...garland,
      nub([0, RIDGE - 0.28, ROOF.front + 0.05], [0.09, 0.09, 0.07], '#ff6a55'),
      // the gables
      ...[BODY.back + 0.02, BODY.front - 0.02].flatMap((z) => Array.from({ length: 5 }, (_, i) => {
        const y = BODY.top + i * 0.22;
        const half = Math.min(BODY.half, (RIDGE - y - 0.3) / SLOPE);
        return box(half * 2, 0.23, 0.05, 0.01, i % 2 ? PLANK : WALL, [0, y + 0.1, z]);
      })),
    ]),
    rim([[-ROOF_HALF, EAVE - 0.05, ROOF.front], [-ROOF_HALF / 2, (RIDGE + EAVE) / 2 - 0.1, ROOF.front], [0, RIDGE - 0.2, ROOF.front],
      [ROOF_HALF / 2, (RIDGE + EAVE) / 2 - 0.1, ROOF.front], [ROOF_HALF, EAVE - 0.05, ROOF.front]]),
    // on the front end of the ridge, where a theme's star is seen
    topPoint(0, RIDGE + 0.04, ROOF.front + 0.04, 0.3),
  );
}

/** The two beams that carry the cables out, each with its wheel. The cabins are not turned with the house. */
function beams() {
  return mesh([-1, 1].flatMap((s) => [
    box(0.95, 0.12, 0.12, 0.03, BEAM, [s * 1.55, WHEEL + 0.07, 0.3]),
    rod([[s * 1.2, WHEEL - 0.45, 0.3], [s * 1.55, WHEEL - 0.1, 0.3], [s * 1.75, WHEEL + 0.04, 0.3]], 0.035, BEAM, 5),
    cyl(0.1, 0.1, 0.08, role('trim'), [s * 2.0, WHEEL, 0.3], 14).translate(0, -WHEEL, -0.3).rotateX(Math.PI / 2).translate(0, WHEEL, 0.3),
    nub([s * 2.0, WHEEL, 0.36], [0.035, 0.035, 0.02], INK),
  ]));
}

/** The dial: a face with twelve dots inside a ring, and the rays of a sun. The hand is a part of its own. */
function dial() {
  const flat = (r, depth, colour, front) => cyl(r, r, depth, colour, [0, 0, 0], 36).rotateX(Math.PI / 2).translate(0, DIAL.height, front);
  const rays = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * TAU;
    const length = i % 2 ? DIAL.rays - DIAL.r - 0.06 : DIAL.rays - DIAL.r;
    return cone(0.075, length, i % 2 ? '#ffb52e' : '#ffd23e', [0, DIAL.r + length / 2, 0], 6)
      .rotateZ(-a).translate(0, DIAL.height, DIAL.front - 0.03);
  });
  const dots = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * TAU;
    const size = i % 3 ? 0.035 : 0.06;
    return nub([Math.sin(a) * DIAL.r * 0.76, DIAL.height + Math.cos(a) * DIAL.r * 0.76, DIAL.front + 0.045], [size, size, 0.015], '#173f45');
  });
  return mesh([...rays, flat(DIAL.r, 0.07, '#ffd23e', DIAL.front - 0.02), flat(DIAL.r - 0.09, 0.07, '#ffffff', DIAL.front), ...dots]);
}

function house() {
  const planks = Array.from({ length: 8 }, (_, i) => {
    const x = -BODY.half + (i + 0.5) * (BODY.half / 4);
    return box(BODY.half / 4 - 0.012, BODY.top - BODY.floor, 0.04, 0.01, i % 2 ? PLANK : WALL, [x, (BODY.top + BODY.floor) / 2, BODY.front - 0.02]);
  });
  const windows = [-1, 1].flatMap((s) => [
    box(DOORS.width + 0.05, DOORS.height + 0.05, 0.03, 0.02, BEAM, [s * DOORS.across, BALCONY + DOORS.height / 2, BODY.front + 0.002]),
    box(DOORS.width - 0.02, DOORS.height - 0.02, 0.02, 0.01, DARK, [s * DOORS.across, BALCONY + DOORS.height / 2, BODY.front + 0.016]),
  ]);
  const behind = [
    ...Array.from({ length: 8 }, (_, i) => box(BODY.half / 4 - 0.012, BODY.top - BODY.floor, 0.04, 0.01, i % 2 ? PLANK : WALL,
      [-BODY.half + (i + 0.5) * (BODY.half / 4), (BODY.top + BODY.floor) / 2, BODY.back + 0.01])),
    // a round window with a cross, so that the house has no blind side
    cyl(0.34, 0.34, 0.03, DARK, [0, 0, 0], 24).rotateX(Math.PI / 2).translate(0, 5.05, BODY.back - 0.015),
    donut(0.36, 0.045, BEAM, [0, 5.05, BODY.back - 0.03]),
    box(0.66, 0.05, 0.02, 0.008, BEAM, [0, 5.05, BODY.back - 0.035]), box(0.05, 0.66, 0.02, 0.008, BEAM, [0, 5.05, BODY.back - 0.035]),
  ];
  const hole = cyl(0.17, 0.17, 0.03, DARK, [0, 0, 0], 18).rotateX(Math.PI / 2).translate(0, BIRD.height, BIRD.front + 0.015);
  return mesh([
    box(BODY.half * 2, BODY.top - BODY.floor, BODY.front - BODY.back - 0.08, 0.05, WALL, [0, (BODY.top + BODY.floor) / 2, (BODY.front + BODY.back) / 2]),
    ...planks,
    ...behind,
    ...windows,
    hole,
    donut(0.19, 0.035, role('trim'), [0, BIRD.height, BIRD.front + 0.02]),
    box(0.22, 0.04, 0.16, 0.01, BEAM, [0, BIRD.height - 0.2, BIRD.front + 0.07]),
    box(BODY.half * 2 + 0.12, 0.12, BODY.front - BODY.back + 0.08, 0.04, BEAM, [0, BODY.floor + 0.04, (BODY.front + BODY.back) / 2]),
    ...both((s) => box(0.09, BODY.top - BODY.floor, 0.09, 0.02, BEAM, [s * BODY.half, (BODY.top + BODY.floor) / 2, BODY.front - 0.03])),
  ]);
}

/** The balcony, round in front, with a low rail that hides nobody. */
function porch() {
  const n = 14;
  const edge = Array.from({ length: n + 1 }, (_, i) => -PORCH.half + (2 * PORCH.half * i) / n);
  const floorBoards = edge.slice(0, -1).map((x, i) => {
    const middle = x + PORCH.half / n;
    const depth = porchEdge(middle) - PORCH.back + 0.04;
    return box((2 * PORCH.half) / n + 0.004, 0.09, depth, 0.008, i % 2 ? PLANK : WALL, [middle, BALCONY - 0.045, PORCH.back + depth / 2 - 0.04]);
  });
  const rail = edge.map((x) => [x, BALCONY + 0.14, porchEdge(x) - 0.01]);
  const posts = edge.filter((_, i) => i % 2 === 0).map((x) => cyl(0.022, 0.022, 0.14, role('trim'), [x, BALCONY + 0.07, porchEdge(x) - 0.01], 6));
  return group(
    mesh([...floorBoards, rod(rail, 0.028, role('trim'), 40), ...posts]),
    rim(rail.filter((_, i) => i % 3 === 0).map(([x, y, z]) => [x, y - 0.18, z + 0.02])),
  );
}

/** Lamps beside the dial, for the evening. */
const lanterns = () => group(
  mesh(both((s) => [
    nub([s * 0.95, 5.55, BODY.front + 0.08], [0.09, 0.12, 0.08], '#fff3b0'),
    cyl(0.05, 0.11, 0.07, BEAM, [s * 0.95, 5.69, BODY.front + 0.08], 8),
  ])),
  lamp(-0.95, 5.55, BODY.front + 0.12, 1.1), lamp(0.95, 5.55, BODY.front + 0.12, 1.1),
);

/**
 * A round wooden step with a yellow ring, open in the middle, where a cabin comes to rest. In the shape the ring is a flat
 * band of colour: a thin round rod would be lost when its triangles are made fewer.
 */
function landing([x, y], flat) {
  const { r, hole, height } = LANDING;
  const lathe = (points, colour) => paintFlat(new LatheGeometry(points.map(([a, b]) => new Vector2(a, b)).reverse(), 40), colour);
  return at(floor(mesh([
    lathe([[hole, 0], [hole, height], [r, height], [r + 0.02, 0]], role('base', 'dark')),
    flat ? lathe([[r - 0.06, height + 0.008], [r - 0.005, height + 0.008]], role('trim'))
      : donut(r - 0.03, 0.018, role('trim'), [0, height + 0.006, 0], [Math.PI / 2, 0, 0]),
  ])), x, 0, y, 0);
}

/** All that stands still; `flat`: as a shape. */
function whole(flat) {
  return group(
    at(group(tree(), house(), roof(), beams(), dial(), porch(), lanterns(), frontPoint(0, 4.0, PORCH.front)), 0, 0, 0, HOUSE * TAU),
    ...CABINS.map((cabin) => landing(cabin, flat)),
    around(spec), booth(spec),
    footPoint(-0.3, 0.25), footPoint(0.3, -0.2), postPoint(0, 3.5, 0.45),
  );
}

export default {
  name: 'sun-clock',
  set: 'meadow',
  casts: true,
  ride: { big: 4 },
  frames: { e: () => whole(false) },
  shapes: { e: () => whole(true) },
};
