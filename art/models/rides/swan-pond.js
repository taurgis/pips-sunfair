/**
 * @file The swan pond as it stands (docs/rides/swan-pond.md): water with an uneven edge, a small island, the
 * landing stage with its posts and lamps, a board to step from where the other boats rest, the fence and the booth.
 * The boats are models of their own (swan-boat.js); the numbers of the ground come from render/rides/.
 */
import * as THREE from 'three';
import {
  ball, both, box, cyl, floor, footPoint, glowing, group, lamp, mesh, nub, paintFlat, postPoint, rim, rod, role,
} from '../../kit/index.js';
import { around, booth } from './form.js';
import { headingAt, RESTS, shore, STAGE, wayAt } from '../../../src/render/rides/swan-pond-ground.js';
import spec from '../../../src/shared/catalog/rides/swan-pond.js';

const TAU = Math.PI * 2;

/** A flat piece of ground inside the edge that `edge(a)` gives, at height `y`. */
function sheet(edge, colour, y, n = 96) {
  const points = Array.from({ length: n }, (_, i) => edge(i / n));
  const middle = points.reduce(([a, b], [x, z]) => [a + x / n, b + z / n], [0, 0]);
  const corners = [];
  points.forEach((p, i) => {
    const q = points[(i + 1) % n];
    corners.push(middle[0], y, middle[1], p[0], y, p[1], q[0], y, q[1]);
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(corners, 3));
  geometry.computeVertexNormals();
  if (geometry.attributes.normal.getY(0) < 0) {
    for (let t = 0; t < corners.length; t += 9) {
      for (let k = 0; k < 3; k++) [corners[t + 3 + k], corners[t + 6 + k]] = [corners[t + 6 + k], corners[t + 3 + k]];
    }
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(corners, 3));
    geometry.computeVertexNormals();
  }
  return paintFlat(geometry, colour);
}

const oval = (cx, cy, a, b, wobble = 0) => (s) => {
  const w = 1 + wobble * Math.sin(s * TAU * 3 + 1);
  return [cx + Math.sin(s * TAU) * a * w, cy + Math.cos(s * TAU) * b * w];
};

/** A short pale line on the water, bent a little. */
const streak = (x, y, long, bend) => rod([[x - long / 2, 0.012, y], [x, 0.012, y + bend], [x + long / 2, 0.012, y]], 0.009, '#8bd3f5', 6);

const water = () => floor(mesh([
  sheet((a) => shore(a, 0.1), '#d9c79a', 0.002),
  sheet((a) => shore(a, 0.015), '#3d8bf2', 0.004),
  sheet((a) => shore(a, -0.045), '#5fb7e8', 0.006),
  sheet((a) => shore(a, -0.2), '#5fc4ee', 0.008),
  streak(-0.95, -0.17, 0.26, 0.04), streak(1.0, 0.1, 0.22, -0.03), streak(-1.75, -0.55, 0.2, 0.02),
  streak(0.85, -0.88, 0.3, 0.03), streak(-0.85, 0.86, 0.2, -0.02), streak(1.6, 0.72, 0.22, 0.02),
  streak(-1.82, 0.55, 0.16, 0.02),
]));

/** Stones round the water, of many sizes, in clumps: an edge that is nowhere the same. None at the stage. */
function stones() {
  const out = [];
  for (let i = 0; i < 70; i++) {
    const a = (i + 0.45 * Math.sin(i * 7.3)) / 70;
    const [x, y] = shore(a, 0.035 + 0.02 * Math.sin(i * 3.1));
    if (y > STAGE.back && x > STAGE.left - 0.2 && x < STAGE.right + 0.2) continue;
    const size = 0.035 + 0.04 * Math.abs(Math.sin(i * 2.3) * Math.sin(i * 0.9));
    out.push(nub([x, size * 0.25, y], [size * 1.25, size * 0.7, size], i % 3 ? '#b9c2c6' : '#aab6bd'));
  }
  return floor(mesh(out));
}

/** Reeds with their brown heads, in the corners that no boat reaches. */
function reeds(x, y, n) {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU * 2.6;
    const at = [x + Math.sin(a) * 0.03 * (1 + (i % 3)), y + Math.cos(a) * 0.025 * (1 + (i % 2))];
    const high = 0.22 + 0.07 * (i % 3);
    const lean = 0.05 * Math.sin(i * 2.1);
    return [
      rod([[at[0], 0, at[1]], [at[0] + lean * 0.4, high * 0.6, at[1]], [at[0] + lean, high, at[1]]], 0.011, role('leaf', 'dark'), 8),
      ...(i % 2 ? [nub([at[0] + lean, high + 0.02, at[1]], [0.022, 0.055, 0.022], '#8a5a34')] : []),
    ];
  }).flat();
}

const pad = (x, y, r) => sheet((s) => (s < 0.12 ? [x, y] : oval(x, y, r, r * 0.8)(s)), '#6cc35a', 0.016, 18);

function island() {
  const [x, y] = [-0.02, -0.05];
  return group(
    floor(mesh([
      sheet(oval(x, y, 0.62, 0.15, 0.07), '#d9c79a', 0.02, 40),
      sheet(oval(x, y, 0.56, 0.12, 0.07), '#8bd36f', 0.03, 40),
      pad(-0.86, -0.04, 0.09), pad(0.8, -0.1, 0.08), pad(0.73, 0.04, 0.055), pad(-0.95, 0.1, 0.06),
    ])),
    mesh([
      ...reeds(x - 0.3, y - 0.01, 6),
      nub([x + 0.12, 0.07, y], [0.1, 0.07, 0.07], role('leaf')),
      nub([x + 0.34, 0.055, y + 0.02], [0.07, 0.05, 0.05], role('leaf', 'light')),
      ...[0, 1, 2, 3, 4].map((i) => nub(
        [x + 0.34 + Math.sin((i / 5) * TAU) * 0.035, 0.11, y + 0.02 + Math.cos((i / 5) * TAU) * 0.03],
        [0.03, 0.018, 0.026], role('bloom'),
      )),
      ball([x + 0.34, 0.125, y + 0.02], [0.018, 0.015, 0.018], '#ffd23e'),
    ]),
  );
}

/** A lamp on a tall post in the line of the fence, lit in the evening. Behind the walkers, so nobody meets it. */
function lampPost(x, y) {
  return group(
    mesh([
      cyl(0.018, 0.022, 0.84, '#8a5a34', [x, 0.42, y], 8),
      cyl(0.045, 0.045, 0.02, '#5b3a22', [x, 0.845, y], 8),
      ball([x, 0.89, y], [0.038, 0.042, 0.038], glowing('#ffe08a')),
      cyl(0.008, 0.045, 0.035, '#5b3a22', [x, 0.945, y], 8),
    ]),
    lamp(x, 0.89, y, 0.75),
    postPoint(x, 0.7, y),
  );
}

const rope = (x0, x1, y, high, sag) => rod([[x0, high, y], [(x0 + x1) / 2, high - sag, y], [x1, high, y]], 0.011, '#f3d9a8', 10);

/**
 * The posts that carry the planks, with a rope slung from one to the next for the boats to lie against. Nothing
 * stands up from the planks on the water side: the walkers need all of it.
 */
function mooring(left, right, y, high) {
  const at = [0.05, 0.36, 0.67, 0.95].map((s) => left + (right - left) * s);
  return mesh([
    ...at.map((x) => cyl(0.026, 0.028, high, '#8a5a34', [x, high / 2, y], 8)),
    ...at.slice(1).map((x, i) => rope(at[i], x, y - 0.012, 0.13, 0.03)),
  ]);
}

function stage() {
  const { left, right, back, front, height } = STAGE;
  const planks = 9;
  const wide = (right - left) / planks;
  const deep = front - back;
  const middle = (back + front) / 2;
  const boards = Array.from({ length: planks }, (_, i) =>
    box(wide - 0.012, 0.045, deep, 0.008, i % 2 ? '#d9a373' : '#e0b183', [left + wide * (i + 0.5), height - 0.022, middle]));
  /* A short slope at each end, so that nobody has to jump onto the stage. */
  const slope = (x, way) => {
    const g = new THREE.BoxGeometry(0.284, 0.025, deep - 0.02);
    g.rotateZ(-way * Math.atan2(height, 0.2));
    g.translate(x + way * 0.1, height / 2 - 0.012, middle);
    return paintFlat(g, '#c98f5a');
  };
  return group(
    floor(mesh([
      ...boards,
      box(right - left, 0.06, 0.03, 0.008, '#8a5a34', [(left + right) / 2, height - 0.07, back + 0.02]),
      slope(left, -1),
      slope(right, 1),
    ])),
    mooring(left, right, back + 0.035, height - 0.02),
    lampPost(left + 0.04, front + 0.025),
    lampPost(right - 0.04, front + 0.025),
    mesh([rope(left + 0.04, right - 0.04, front + 0.025, 0.66, 0.1)]),
  );
}

/** A board from the bank to where a boat rests, to hop from. */
function step(u) {
  const [x, y] = wayAt(u);
  const heading = headingAt(u);
  const [nx, ny] = [Math.cos(heading * TAU), -Math.sin(heading * TAU)];
  const turn = heading * TAU;
  const plank = new THREE.BoxGeometry(0.21, 0.03, 0.62);
  plank.rotateY(turn);
  plank.translate(x + nx * 0.5 - Math.sin(turn) * 0.1, 0.055, y + ny * 0.5 - Math.cos(turn) * 0.1);
  const legs = both((s) => cyl(0.022, 0.022, 0.09, '#8a5a34', [
    x + nx * 0.44 + Math.sin(turn) * (s * 0.27 - 0.1), 0.045, y + ny * 0.44 + Math.cos(turn) * (s * 0.27 - 0.1),
  ], 8));
  return floor(mesh([paintFlat(plank, '#d9a373'), ...legs]));
}

const pond = () => group(
  water(),
  stones(),
  island(),
  stage(),
  ...RESTS.slice(1).map(step),
  mesh([...reeds(-1.82, -0.81, 8), ...reeds(-1.82, 0.75, 7), ...reeds(1.8, 0.75, 6)]),
  around(spec),
  booth(spec),
  /* For a theme: a string along the back fence, and places on the ground inside it. */
  rim([-2.44, -1.6, -0.75, 0.1, 0.95, 1.8].map((x) => [x, 0.32, -1.47, 0])),
  footPoint(-2.45, -1.45),
  footPoint(-2.45, 1.4),
);

export default {
  name: 'swan-pond',
  ride: { big: 2.4 },
  set: 'garden',
  casts: true,
  frames: { e: pond },
};
