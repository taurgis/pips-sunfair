/**
 * @file One swan boat (docs/rides/swan-pond.md): a tub with a flat bottom that you sit in, with a swan as its
 * shell: the breast in front, the wings as its sides with three rows of feathers, the tail and the paddle wheel
 * behind, and the neck in front of the two seats. And the small things that go with it: the number round the neck,
 * the lantern on the tail, foam and ripples. The waterline is y = 0; the boat looks at +z.
 */
import * as THREE from 'three';
import {
  INK, ball, both, box, cyl, donut, glowing, group, lamp, mesh, nub, paintFlat, rod, role, tube,
} from '../../kit/index.js';
import { BOAT } from '../../../src/render/rides/swan-pond-ground.js';

const TAU = Math.PI * 2;
const WHITE = '#ffffff';
const SHADE = '#e3ecf2';
const FEATHER = '#c8d0e2';

/** The measures that the shapes are drawn with; `swan` scales them to BOAT. */
const DRAWN = Object.freeze({ back: -0.62, front: 0.63, half: 0.36, rim: 0.26 });
/** Where the open part, in which you sit, begins and ends. */
const OPEN = Object.freeze({ back: -0.42, front: 0.3 });

/** Half the width at `z`. */
export function halfAt(z) {
  if (z < -0.4) return DRAWN.half * (1 - ((-0.4 - z) / (-0.4 - DRAWN.back)) * 0.7);
  if (z > 0.2) return DRAWN.half * Math.sqrt(Math.max(0, 1 - ((z - 0.2) / (DRAWN.front - 0.2)) ** 2));
  return DRAWN.half;
}

/** How high the sides are at `z`: the wings rise to the tail, the breast stands up and rounds off to the bow. */
export function sideAt(z) {
  if (z < 0) return DRAWN.rim + 0.12 * Math.sin(Math.min(1, -z / 0.55) * (Math.PI / 2)) ** 2;
  return DRAWN.rim + 0.045 * Math.sin(Math.max(0, Math.min(1, z / 0.42)) * (Math.PI / 2)) ** 3 - 0.12 * Math.max(0, (z - 0.42) / 0.21) ** 2;
}

/** How far the bottom is off the water at `z`: the bow and the stern curve up. */
const keelAt = (z) => 0.1 * Math.max(0, (z - 0.34) / 0.29) ** 2 + 0.09 * Math.max(0, (-z - 0.4) / 0.22) ** 2;

/** Triangles that look the way `towards(x, y, z)` says from their middle: a surface is only seen from its front. */
function skin(corners, towards, colour) {
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  for (let t = 0; t < corners.length; t += 9) {
    a.fromArray(corners, t);
    b.fromArray(corners, t + 3).sub(a);
    c.fromArray(corners, t + 6).sub(a);
    const middle = [0, 1, 2].map((k) => (corners[t + k] + corners[t + 3 + k] + corners[t + 6 + k]) / 3);
    if (b.cross(c).dot(new THREE.Vector3(...towards(...middle))) < 0) {
      for (let k = 0; k < 3; k++) [corners[t + 3 + k], corners[t + 6 + k]] = [corners[t + 6 + k], corners[t + 3 + k]];
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(corners, 3));
  geometry.computeVertexNormals();
  return paintFlat(geometry, colour);
}

/** Away from the boat's middle line, towards it, and up. */
const OUTWARDS = (x, y) => [x, y - 0.14, 0];
const INWARDS = (x, y) => [-x, 0.14 - y, 0];
const UPWARDS = () => [0, 1, 0];

/** A skin over cross sections: `section(z)` gives points [x, y] from one side to the other. */
function loft(from, to, n, section, colour, towards = OUTWARDS) {
  const rows = Array.from({ length: n + 1 }, (_, i) => {
    const z = from + ((to - from) * i) / n;
    return section(z).map(([x, y]) => [x, y, z]);
  });
  const corners = [];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < rows[i].length - 1; j++) {
      const [a, b, c, d] = [rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]];
      corners.push(...a, ...b, ...c, ...a, ...c, ...d);
    }
  }
  return skin(corners, towards, colour);
}

/** A flat wall across the boat at `z`, inside the sides, that looks to `way` (1 to the bow, -1 to the tail). */
function bulkhead(z, way, colour) {
  const w = halfAt(z) - 0.03;
  const h = sideAt(z);
  return skin([-w, 0.03, z, w, 0.03, z, w, h, z, -w, 0.03, z, w, h, z, -w, h, z], () => [0, 0, way], colour);
}

/** The outside of one side, `s` -1 or 1, from the waterline to the top edge of the wing. */
const flank = (s) => (z) => {
  const w = halfAt(z);
  const h = sideAt(z);
  const k = keelAt(z);
  const up = (share) => k + (h - k) * share;
  const points = [[w * 0.6, k], [w * 0.88, up(0.08)], [w * 0.985, up(0.3)], [w, up(0.62)], [w * 0.985, up(0.9)], [w * 0.95, h]];
  const list = points.map(([x, y]) => [x * s, y]);
  return s > 0 ? list.reverse() : list;
};
const lip = (s) => (z) => {
  const w = halfAt(z);
  const h = sideAt(z);
  const list = [[(w * 0.95) * s, h], [(w - 0.022) * s, h + 0.012], [(w - 0.028) * s, h - 0.01]];
  return s > 0 ? list : list.reverse();
};
const inner = (s) => (z) => {
  const w = halfAt(z);
  const list = [[(w - 0.028) * s, sideAt(z) - 0.01], [(w - 0.04) * s, 0.035]];
  return s > 0 ? list : list.reverse();
};
/** A closed top, over the breast and under the tail. */
const dome = (rise) => (z) => {
  const w = halfAt(z) * 0.95;
  const h = sideAt(z);
  return [-1, -0.75, -0.4, 0, 0.4, 0.75, 1].map((s) => [-w * s, h + rise * (1 - s * s)]);
};

function hull() {
  return [
    ...both((s) => [
      loft(DRAWN.back, DRAWN.front, 36, flank(s), WHITE),
      loft(OPEN.back, OPEN.front, 16, lip(s), SHADE, UPWARDS),
      loft(OPEN.back, OPEN.front, 16, inner(s), '#9db4c6', INWARDS),
      /* The fender along the waterline. */
      rod([DRAWN.back + 0.08, -0.4, -0.2, 0, 0.2, 0.34, 0.45, 0.52].map((z) => [halfAt(z) * 0.89 * s, keelAt(z) + 0.028, z]),
        0.015, role('car1'), 24),
    ]),
    loft(OPEN.front, DRAWN.front, 14, dome(0.05), WHITE, UPWARDS),
    loft(OPEN.front, DRAWN.front, 14, (z) => [[-halfAt(z) * 0.6, keelAt(z)], [0, keelAt(z)], [halfAt(z) * 0.6, keelAt(z)]], WHITE, () => [0, -1, 1]),
    loft(DRAWN.back, OPEN.back, 8, dome(0.035), WHITE, UPWARDS),
    loft(OPEN.back, OPEN.front, 4, (z) => [[halfAt(z) - 0.035, 0.05], [0, 0.05], [-halfAt(z) + 0.035, 0.05]], '#8aa4ba', UPWARDS),
    bulkhead(OPEN.front, -1, '#b9c2d6'),
    bulkhead(OPEN.back, 1, '#b9c2d6'),
    bulkhead(OPEN.front + 0.006, 1, WHITE),
    bulkhead(OPEN.back - 0.006, -1, WHITE),
    bulkhead(DRAWN.back + 0.004, -1, WHITE),
  ];
}

/** A line on the side of the hull, from [z, y] to [z, y]. */
const onSide = (s, points, r, colour, steps = 20) => rod(points.map(([z, y]) => [(halfAt(z) + 0.004) * s, y, z]), r, colour, steps);

/** The wing in relief: a clear edge, round at the shoulder and pointed at the back, and one row of long feathers. */
function wing(s) {
  return [
    onSide(s, [[-0.56, 0.34], [-0.36, 0.3], [-0.14, 0.235], [0.04, 0.235], [0.17, 0.215], [0.235, 0.165], [0.2, 0.11], [0.08, 0.075],
      [-0.1, 0.07], [-0.3, 0.115], [-0.45, 0.2], [-0.56, 0.34]], 0.02, '#8595ae', 44),
    onSide(s, [[0.09, 0.15], [-0.08, 0.14], [-0.27, 0.17], [-0.43, 0.25]], 0.017, FEATHER),
  ];
}

/** The inside: the bench with its back, pedals and the steering handle between them. */
function inside() {
  return [
    box(0.62, 0.14, 0.045, 0.015, role('cloth'), [0, 0.16, -0.395]),
    box(0.62, 0.03, 0.09, 0.012, role('cloth', 'dark'), [0, 0.06, -0.34]),
    ...both((s) => [0.085, 0.245].map((x) => box(0.055, 0.022, 0.07, 0.008, '#5b7a8c', [x * s, 0.062, 0.2]))),
    rod([[0, 0.05, 0.2], [0, 0.15, 0.17], [0, 0.22, 0.12]], 0.014, '#5b7a8c', 8),
    donut(0.04, 0.012, '#2f4767', [0, 0.23, 0.115], [-0.9, 0, 0]),
  ];
}

/** The tail that turns up, and the paddle wheel under it, half in the water. */
function stern() {
  const wheel = DRAWN.back - 0.02;
  return [
    tube({
      path: [[0, 0.3, -0.48], [0, 0.39, -0.61], [0, 0.52, -0.68]],
      steps: 12,
      ring: 12,
      radius: (t) => 0.13 * (1 - t) + 0.014,
      color: (t, th, out) => out.set(WHITE),
    }),
    ...both((s) => tube({
      path: [[0.09 * s, 0.31, -0.45], [0.12 * s, 0.39, -0.58], [0.15 * s, 0.47, -0.64]],
      steps: 10,
      ring: 8,
      radius: (t) => 0.06 * (1 - t) + 0.01,
      color: (t, th, out) => out.set(SHADE),
    })),
    ...both((s) => [
      donut(0.11, 0.014, '#5b7a8c', [0.07 * s, 0, wheel], [0, Math.PI / 2, 0], Math.PI, 16),
      ...[0.17, 0.5, 0.83].map((k) => rod(
        [[0.07 * s, 0, wheel], [0.07 * s, Math.sin(k * Math.PI) * 0.11, wheel + Math.cos(k * Math.PI) * 0.11]], 0.009, '#5b7a8c', 2,
      )),
    ]),
    ...[0.17, 0.5, 0.83].map((k) => box(0.14, 0.012, 0.05, 0.004, '#8595ae', [0, Math.sin(k * Math.PI) * 0.1, wheel + Math.cos(k * Math.PI) * 0.1])),
  ];
}

/** The neck, an S from the breast to the head. */
export const NECK = Object.freeze([
  [0, 0.24, 0.43], [0, 0.38, 0.52], [0, 0.52, 0.47], [0, 0.66, 0.37], [0, 0.82, 0.35], [0, 0.94, 0.41], [0, 0.985, 0.5],
]);
const neck = () => [
  tube({ path: NECK.map((p) => [...p]), steps: 26, ring: 12, radius: (t) => 0.082 - 0.032 * t, color: (t, th, out) => out.set(WHITE) }),
  ball([0, 0.99, 0.52], [0.072, 0.068, 0.095], WHITE),
  /* An orange beak with the black knob of a swan, and black from the beak to the eye. */
  tube({
    path: [[0, 0.98, 0.595], [0, 0.955, 0.66], [0, 0.925, 0.72]],
    steps: 8,
    ring: 8,
    radius: (t) => 0.04 * (1 - t) + 0.008,
    color: (t, th, out) => out.set('#ff8f2e'),
  }),
  nub([0, 1.02, 0.59], [0.032, 0.032, 0.034], INK),
  ...both((s) => [
    nub([0.04 * s, 0.99, 0.585], [0.018, 0.024, 0.04], INK),
    nub([0.063 * s, 1.005, 0.545], [0.016, 0.019, 0.016], INK),
  ]),
];

/** The digits 1 to 4 in five rows of three. */
const DIGITS = {
  1: ['.#.', '##.', '.#.', '.#.', '###'],
  2: ['###', '..#', '###', '#..', '###'],
  3: ['###', '..#', '.##', '..#', '###'],
  4: ['#.#', '#.#', '###', '..#', '..#'],
};
const DOT = 0.022;

/** A yellow band round the neck with its number on four sides, so that one side always looks at you. */
function band(n) {
  /* Flat marks, one for each run of dots in a row, and eight sides to the band: a number has to stay sharp with few
     triangles. */
  const marks = [0.125, 0.375, 0.625, 0.875].flatMap((a) => DIGITS[n].flatMap((row, i) => [...row.matchAll(/#+/g)].map((run) => {
    const long = run[0].length;
    const g = new THREE.PlaneGeometry(long * DOT, DOT).translate((run.index + long / 2 - 1.5) * DOT, (2 - i) * DOT, 0.0855);
    g.rotateY(a * TAU);
    return paintFlat(g, INK);
  })));
  const ring = new THREE.CylinderGeometry(0.092, 0.092, 0.13, 8, 1, true, Math.PI / 8);
  return [paintFlat(ring, '#ffd23e'), ...marks].map((g) => g.translate(0, 0.55, 0.45));
}

/** The lantern on the tip of the tail. */
const lantern = () => [
  cyl(0.045, 0.035, 0.018, '#5b3a22', [0, 0.53, -0.68], 10),
  ball([0, 0.58, -0.68], [0.042, 0.048, 0.042], glowing('#ffe08a')),
  cyl(0.01, 0.048, 0.032, '#5b3a22', [0, 0.635, -0.68], 10),
];

/** From the numbers that the shapes above are drawn with to the size of the boat. */
const SIZE = Object.freeze({ x: BOAT.half / DRAWN.half, y: 0.92, z: (BOAT.front - BOAT.back) / (DRAWN.front - DRAWN.back) });

const scaled = (geometries) => {
  const made = mesh(geometries);
  made.scale.set(SIZE.x, SIZE.y, SIZE.z);
  return made;
};

/** The boat with its lantern. */
export const swan = () => group(
  scaled([...hull(), ...wing(1), ...wing(-1), ...inside(), ...stern(), ...neck(), ...lantern()]),
  lamp(0, 0.58 * SIZE.y, -0.68 * SIZE.z, 0.55),
);

/* It moves on the ride, so it is drawn live from its shape, and has no pictures. */
const boat = {
  name: 'swan-boat',
  set: 'garden',
  ride: { big: 0.9, keep: 150, cap: [700] },
  live: true,
  outline: false,
  frames: {},
  shapes: { e: swan },
};

/* The number sits where its boat is: it is put at the same place, turn and lean. One shape for each number, so
   that four boats share one hull. */
const number = {
  name: 'swan-number',
  set: 'garden',
  ride: { keep: 80 },
  live: true,
  outline: false,
  frames: {},
  shapes: Object.fromEntries([1, 2, 3, 4].map((n) => [`${n}`, () => group(scaled(band(n)))])),
};

/* ------------------------------------------------------------------ foam and ripples */

/* A short stroke of foam along +z, so that two rows of them read as the two lines of a wake and not as bubbles, and
   a ring. Both flat on the water and of few triangles: there are twenty of them on the pond. */
const flat = (g, colour) => () => group(mesh([paintFlat(g.rotateX(-Math.PI / 2), colour)]));
const foam = (r) => flat(new THREE.CircleGeometry(1, 6).scale(r * 0.34, r * 1.4, 1), '#f2f8fc');
const ring = (r) => flat(new THREE.RingGeometry(r - 0.012, r + 0.012, 10), '#c6eefb');

const wake = {
  name: 'swan-wake',
  set: 'garden',
  live: true,
  outline: false,
  frames: {},
  shapes: { 0: foam(0.068), 1: foam(0.048), r: ring(0.1) },
};

export default [boat, number, wake];
