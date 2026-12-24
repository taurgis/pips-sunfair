/**
 * @file What is built round the giraffe (docs/rides/giraffe-slide.md): the stairs behind the tail, the saddle with
 * its railing, and the slide, an open trough on its own posts with a row of lamps along the outer edge and a
 * cushion at the end. The numbers are those on which the visitors move (render/rides/giraffe-slide-way.js).
 */
import * as THREE from 'three';
import { box, cyl, footPoint, frontPoint, glowing, group, lamp, mesh, nub, paintFlat, postPoint, rim, rod, role, topPoint } from '../../kit/index.js';
import { MID, RISER, SADDLE, SLIDE, STAIRS, TURNING, slideAt } from '../../../src/render/rides/giraffe-slide-way.js';
import { BACK } from './giraffe-tower.js';

const METAL = '#9fb0ba';
const LAMP = '#ffe08a';
/** How high a hand rail stands above the floor. */
const RAIL = 0.34;

/* ------------------------------------------------------------------ the stairs */

/** The closed side of the stairs: a board under the treads, from the ground to the landing. */
function stringer(x, side) {
  const { foot, steps, high } = STAIRS;
  const top = foot - steps * RISER;
  // Along the run: its upper edge lies just under the noses, its lower edge 0.2 below that.
  const corners = [[0.02, foot + 0.02], [high - 0.02, top], [high - 0.22, top], [0.02, foot - 0.2]].map(([y, z]) => [x + 0.008 * side, y, z]);
  const [a, b, c, d] = corners;
  const g = new THREE.BufferGeometry();
  // Both faces, so that it is seen from either side.
  g.setAttribute('position', new THREE.Float32BufferAttribute([a, b, c, a, c, d, a, c, b, a, d, c].flat(), 3));
  g.computeVertexNormals();
  return paintFlat(g, role('base'));
}

function stairs() {
  const { x, width, foot, steps, high, landing } = STAIRS;
  const top = foot - steps * RISER;
  const half = width / 2;
  // Thick treads with a board set back under each, so that they read as stairs and not as a ladder.
  const treads = Array.from({ length: steps }, (_, i) => [
    box(width, 0.055, RISER + 0.02, 0.014, role('base', 'light'), [x, RISER * (i + 1) - 0.028, foot - RISER * (i + 0.5)]),
    box(width - 0.02, RISER - 0.04, 0.025, 0.006, role('base', 'dark'), [x, RISER * (i + 0.5) - 0.02, foot - RISER * i - 0.085]),
  ]).flat();
  const sides = [-1, 1].flatMap((s) => {
    const inner = x + (half + 0.012) * s;
    const out = x + (half + 0.022) * s;
    const posts = [0.02, 0.34, 0.66, 0.98].map((k) => {
      const z = foot - k * (foot - top);
      const floor = (foot - z) + RISER * 0.5;
      return rod([[out, Math.max(0, floor - 0.1), z], [out, floor + RAIL, z]], 0.019, role('post', 'dark'), 3);
    });
    return [
      stringer(inner, s),
      rod([[out, RISER * 0.5 + RAIL, foot - 0.02 * (foot - top)], [out, high + RAIL, top]], 0.03, role('car1'), 10),
      ...posts,
    ];
  });
  // The landing at the top, its rail, and the posts that carry it.
  const deep = top - landing;
  const edge = x - half - 0.022;
  return [
    ...treads,
    ...sides,
    box(width + 0.06, 0.05, deep + 0.03, 0.012, role('base'), [x, high - 0.027, (top + landing) / 2]),
    rod([[edge, high + RAIL, top], [edge, high + RAIL, landing]], 0.02, role('post'), 4),
    rod([[edge, high + RAIL, landing], [SADDLE.left, high + RAIL, landing]], 0.02, role('post'), 4),
    rod([[edge, high - 0.05, landing], [edge, high + RAIL, landing]], 0.014, role('post', 'dark'), 3),
    cyl(0.028, 0.032, high - 0.05, METAL, [edge + 0.02, (high - 0.05) / 2, landing + 0.02], 10),
    cyl(0.022, 0.026, 0.8, METAL, [edge, 0.4, foot - 0.85], 8),
  ];
}

/* ------------------------------------------------------------------ the saddle */

/**
 * The cloth of the saddle lies round the back and hangs down the flanks, with a golden hem. Its shape is that of
 * the body under it, a little larger.
 */
function drape() {
  const { centre, radii } = BACK;
  const reach = 0.36;
  const at = (x, a, grow) => {
    const along = Math.sqrt(1 - ((x - centre[0]) / radii[0]) ** 2) * grow;
    return [x, centre[1] + Math.cos(a) * radii[1] * along, centre[2] + Math.sin(a) * radii[2] * along];
  };
  const strip = (from, to, grow, colour) => {
    const points = [];
    for (let i = 0; i < 14; i++) {
      const [x0, x1] = [i, i + 1].map((k) => centre[0] - reach + (2 * reach * k) / 14);
      for (let j = 0; j < 10; j++) {
        const [a0, a1] = [j, j + 1].map((k) => from + ((to - from) * k) / 10);
        const [p, q, r, t] = [at(x0, a0, grow), at(x1, a0, grow), at(x1, a1, grow), at(x0, a1, grow)];
        points.push(...p, ...r, ...q, ...p, ...t, ...r);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    g.computeVertexNormals();
    return paintFlat(g, colour);
  };
  return [
    strip(-1.75, 1.75, 1.045, role('cloth')),
    strip(-1.9, -1.75, 1.06, role('trim')),
    strip(1.75, 1.9, 1.06, role('trim')),
  ];
}

/** How high the rail is beside the stairs: no higher than a knee, so that the way up is seen to be open. */
const KNEE = 0.13;
/**
 * The rail round the saddle, open where one comes up the stairs and where the slide begins: from, to, how high.
 */
const RAILS = [
  [[SADDLE.left + 0.02, SADDLE.back + 0.02], [0.19, SADDLE.back + 0.02], RAIL],
  [[SADDLE.right - 0.01, -0.66], [SADDLE.right - 0.01, -0.28], RAIL],
  [[SADDLE.left + 0.02, SADDLE.front - 0.02], [SADDLE.right - 0.01, SADDLE.front - 0.02], KNEE],
  [[SADDLE.left + 0.02, -0.26], [SADDLE.left + 0.02, SADDLE.front - 0.02], KNEE],
  [[SADDLE.left + 0.02, SADDLE.back + 0.02], [SADDLE.left + 0.02, STAIRS.landing], RAIL],
];

function saddle() {
  const { left, right, back, front, high } = SADDLE;
  const planks = Array.from({ length: 9 }, (_, i) => {
    const deep = (front - back) / 9;
    return box(right - left, 0.05, deep - 0.006, 0.008, role('base', i % 2 ? 'base' : 'dark'), [(left + right) / 2, high - 0.026, back + deep * (i + 0.5)]);
  });
  const rails = RAILS.flatMap(([a, b, tall]) => {
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.42));
    const posts = Array.from({ length: n + 1 }, (_, i) => {
      const at = [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n];
      const post = rod([[at[0], high, at[1]], [at[0], high + tall, at[1]]], 0.016, role('post', 'dark'), 3);
      return [post, nub([at[0], high + tall + 0.02, at[1]], [0.028, 0.028, 0.028], role('trim'))];
    });
    const bars = tall < RAIL ? [1] : [0.5, 1];
    return [...posts.flat(), ...bars.map((k) => rod([[a[0], high + tall * k, a[1]], [b[0], high + tall * k, b[1]]], 0.015, role('post'), 6))];
  });
  const braces = [-0.82, 0.05].map((x) => rod([[x, 1.34, -0.3], [x, high - 0.06, back + 0.1]], 0.024, role('base', 'dark'), 4));
  return [...planks, ...rails, ...drape(), ...braces];
}

/* ------------------------------------------------------------------ the slide */

/** The cross section of the trough: to the outside, up from its floor, and the colour from there to the next. */
function section() {
  const { floor, side, wall } = SLIDE;
  const paint = role('roof1'), shine = role('roof1', 'light'), under = role('roof1', 'dark');
  const half = [[0.055, 0, paint], [floor, 0, paint], [side - 0.028, 0.045, paint], [side - 0.026, wall - 0.012, shine],
    [side - 0.012, wall, shine], [side + 0.012, wall - 0.012, paint], [side + 0.012, 0.01, under], [side - 0.04, -0.055, under]];
  const right = half;
  const left = [...half].reverse().map(([u, v], i, all) => [-u, v, i + 1 < all.length ? half[all.length - 2 - i][2] : shine]);
  return [...right, ...left];
}

/** The way of the slide, finer where it bends. */
function samples() {
  const from = -0.07, to = TURNING + SLIDE.flat;
  return Array.from({ length: 73 }, (_, i) => from + ((to - from) * i) / 72);
}

/** A corner of the section at one place of the way. Outward is to the left of the way. */
function corner([x, z, y, turn], [u, v]) {
  const a = turn * Math.PI * 2;
  return [x - Math.cos(a) * u, y + v, z + Math.sin(a) * u];
}

function trough() {
  const profile = section();
  const way = samples().map((d) => slideAt(d, [0, 0, 0, 0]).slice());
  const byColour = new Map();
  const put = (colour, ...points) => {
    const list = byColour.get(colour.number) ?? byColour.set(colour.number, { colour, points: [] }).get(colour.number);
    list.points.push(...points.flat());
  };
  for (let i = 0; i + 1 < way.length; i++) {
    profile.forEach(([, , colour], j) => {
      const k = (j + 1) % profile.length;
      const [a, b, c, d] = [corner(way[i], profile[j]), corner(way[i], profile[k]), corner(way[i + 1], profile[k]), corner(way[i + 1], profile[j])];
      put(colour, a, c, b, a, d, c);
    });
  }
  // Both ends are closed, so that nothing is seen into from the ride.
  for (const [end, flip] of [[way[0], false], [way[way.length - 1], true]]) {
    const mid = corner(end, [0, -0.028]);
    profile.forEach((p, j) => {
      const q = profile[(j + 1) % profile.length];
      if (Math.abs(p[0]) > SLIDE.floor || Math.abs(q[0]) > SLIDE.floor) {
        const [a, b] = [corner(end, p), corner(end, q)];
        put(role('roof1', 'dark'), mid, ...(flip ? [a, b] : [b, a]));
      }
    });
  }
  return [...byColour.values()].map(({ colour, points }) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
    g.computeVertexNormals();
    return paintFlat(g, colour);
  });
}

/** Where along the slide its posts stand. */
const POSTS = [0.62, 1.49, 2.36, TURNING + 0.3];

const posts = () => POSTS.flatMap((d) => {
  const [x, z, y] = slideAt(d, [0, 0, 0, 0]);
  return [
    cyl(0.03, 0.034, y - 0.075, METAL, [x, (y - 0.075) / 2, z], 10),
    cyl(0.07, 0.085, 0.035, METAL, [x, 0.018, z], 12),
    nub([x, y - 0.08, z], [0.055, 0.02, 0.055], METAL),
  ];
});

/** One row of lamps along the outer edge: in the evening a curl of light. */
const lampsAlong = Array.from({ length: 9 }, (_, i) => 0.12 + i * 0.39);

function lampAt(d) {
  const [x, z, y, turn] = slideAt(d, [0, 0, 0, 0]);
  return corner([x, z, y, turn], [SLIDE.side + 0.016, SLIDE.wall * 0.62]);
}

/** A soft cushion behind the end. */
const cushion = () => [
  box(0.4, 0.1, 0.48, 0.045, role('car2'), [-0.34, 0.05, 0.95]),
  box(0.3, 0.025, 0.36, 0.012, role('car2', 'light'), [-0.34, 0.096, 0.95]),
];

/** Stairs, saddle and slide, with the lamps and the points of a theme. */
export function frame() {
  const solid = mesh([...stairs(), ...saddle(), ...trough(), ...posts(), ...cushion()]);
  const bulbs = mesh(lampsAlong.map((d) => nub(lampAt(d), [0.028, 0.028, 0.028], glowing(LAMP))));
  const lights = lampsAlong.filter((_, i) => i % 2 === 0).map((d) => {
    const [x, y, z] = lampAt(d);
    return lamp(x, y, z, 0.55);
  });
  const { high, back, front, left, right } = SADDLE;
  return group(
    solid,
    bulbs,
    ...lights,
    rim(Array.from({ length: 8 }, (_, i) => {
      const d = 0.1 + i * 0.45;
      const [x, y, z] = lampAt(d);
      return /** @type {[number, number, number, number]} */ ([x, y + 0.03, z, slideAt(d, [0, 0, 0, 0])[3] - 0.25]);
    })),
    rim([[left, high + RAIL, front], [(left + right) / 2, high + RAIL, front], [right, high + RAIL, front]]),
    postPoint(left + 0.02, high + RAIL, front - 0.02),
    postPoint(right - 0.01, high + RAIL, front - 0.02),
    postPoint(left + 0.02, high + RAIL, back + 0.02),
    topPoint(STAIRS.x - STAIRS.width / 2, high + RAIL + 0.02, STAIRS.landing, 0.08),
    frontPoint(MID - 0.45, 1.4, 0.38),
    footPoint(...slideAt(POSTS[0], [0, 0, 0, 0]).slice(0, 2)),
    footPoint(...slideAt(POSTS[2], [0, 0, 0, 0]).slice(0, 2)),
  );
}
