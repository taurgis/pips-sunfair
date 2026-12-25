/**
 * @file The things that play along on the stage of the story corner (docs/rides/story-corner.md): the turnip and its
 * mound, the window with its shutters, the donkey (two friends in one suit), the three little houses, and what flies:
 * a note, a puff of breath, straws. Each is drawn live. A thing turns about its own middle at the ground.
 */
import * as THREE from 'three';
import { ball, box, cone, cyl, glowing, group, mesh, nub, rod, INK } from '../../kit/index.js';
import { paintFlat } from '../../kit/colour.js';

const PI = Math.PI;

/* ------------------------------------------------------------------ the turnip */

function turnip() {
  const parts = [
    ball([0, 0.3, 0], [0.36, 0.33, 0.34], '#fff3da', { seg: [16, 12] }),
    ball([0, 0.45, 0], [0.33, 0.22, 0.312], '#8a55a8', { seg: [16, 12] }),
    cone(0.07, 0.2, '#fff3da', [0, -0.08, 0], 10),
  ];
  for (const [dx, dz, lean] of [[-0.2, 0.02, 0.42], [-0.07, -0.1, 0.14], [0.08, 0.06, -0.16], [0.2, -0.04, -0.44], [0, 0.12, 0.02]]) {
    parts.push(rod([[dx * 0.35, 0.6, dz * 0.5], [dx, 0.86, dz]], 0.022, '#5d9a3e', 6));
    parts.push(ball([dx * 1.35, 0.96, dz * 1.2], [0.085, 0.19, 0.05], '#6fb04a', { rot: [0, 0, lean] }));
  }
  return mesh(parts);
}

const mound = () => mesh([
  ball([0, 0, 0], [0.45, 0.08, 0.4], '#8a6446'),
  ...Array.from({ length: 9 }, (_, i) => nub([Math.cos(i * 0.7) * 0.42, 0.028, Math.sin(i * 0.7) * 0.37], [0.05, 0.034, 0.05], '#a57a55')),
]);

/* ------------------------------------------------------------------ the window, seen from the front only */

const front = (w, h, x, y, z, colour) => paintFlat(new THREE.PlaneGeometry(w, h).toNonIndexed().translate(x, y, z), colour);

const windowFrame = () => mesh([
  front(0.72, 0.62, 0, 0, 0, '#8a5a34'),
  front(0.6, 0.5, 0, 0, 0.005, '#3d5a6e'),
  front(0.025, 0.5, 0, 0, 0.01, '#8a5a34'),
  front(0.8, 0.055, 0, -0.33, 0.012, '#fff3da'),
]);

const glow = () => mesh([front(0.58, 0.48, 0, 0, 0.008, glowing('#ffd86b')), front(0.025, 0.5, 0, 0, 0.012, '#8a5a34')]);

/** How far a shutter reaches from its hinge over the window, at each of the steps in which it swings out. */
const SWUNG = [1, 0.6, 0.12, -0.45, -0.85];

/** Both shutters at step `k`: hinged at the sides of the window, over it (closed) or out over the wall (open). */
const shutters = (k) => mesh([-1, 1].flatMap((side) => {
  const wide = 0.3 * Math.abs(SWUNG[k]);
  const x = side * (0.3 - (0.3 * SWUNG[k]) / 2);
  return [
    front(wide, 0.54, x, 0, 0.015, '#3f9a86'),
    front(wide * 0.66, 0.035, x, 0.17, 0.022, '#fff3da'),
    front(wide * 0.66, 0.035, x, -0.17, 0.022, '#fff3da'),
  ];
}));

/* ------------------------------------------------------------------ the donkey */

/** Two friends in one donkey suit: four legs, one long head with long ears. It looks to +z. */
function donkey(bray) {
  const fur = '#9aa0ad';
  const pale = '#e9e4da';
  const hoof = '#3d4450';
  const parts = [ball([0, 0.42, 0], [0.17, 0.17, 0.34], fur), ball([0, 0.35, 0], [0.14, 0.11, 0.28], pale)];
  for (const z of [0.2, -0.22]) for (const x of [-0.09, 0.09]) {
    parts.push(rod([[x, 0.34, z], [x, 0.18, z + 0.02], [x, 0.04, z]], 0.042, fur, 6), ball([x, 0.03, z + 0.015], [0.052, 0.036, 0.064], hoof));
  }
  parts.push(rod([[0, 0.47, -0.32], [0, 0.36, -0.42]], 0.018, fur, 5), ball([0, 0.31, -0.43], [0.035, 0.07, 0.035], hoof));
  const up = bray ? 0.04 : 0;
  parts.push(rod([[0, 0.46, 0.24], [0, 0.62 + up, 0.36]], 0.075, fur, 8));
  for (let i = 0; i < 4; i++) parts.push(ball([0, 0.54 + i * 0.045, 0.24 + i * 0.03], [0.022, 0.045, 0.045], hoof));
  parts.push(ball([0, 0.67 + up, 0.4], [0.1, 0.1, 0.12], fur), ball([0, 0.63 + up * 1.8, 0.52], [0.072, 0.064, 0.072], pale));
  for (const s of [-1, 1]) {
    parts.push(ball([s * 0.07, 0.83 + up, 0.36], [0.032, 0.125, 0.025], fur, { rot: [0, 0, -s * 0.3] }),
      ball([s * 0.07, 0.835 + up, 0.38], [0.015, 0.085, 0.01], '#e8c7b8', { rot: [0, 0, -s * 0.3] }),
      nub([s * 0.06, 0.7 + up, 0.5], [0.016, 0.022, 0.012], INK), nub([s * 0.03, 0.64 + up * 1.8, 0.59], [0.01, 0.01, 0.008], INK));
  }
  if (bray) parts.push(ball([0, 0.59, 0.56], [0.045, 0.035, 0.025], '#8a3f55'));
  return mesh(parts);
}

/* ------------------------------------------------------------------ the three little houses */

function gable(w, h, d, colour, y) {
  const g = new THREE.CylinderGeometry(1, 1, d, 3).toNonIndexed();
  g.rotateX(-PI / 2);
  g.scale(w / 1.732, h / 1.5, 1);
  g.translate(0, y + h / 3, 0);
  g.computeVertexNormals();
  return paintFlat(g, colour);
}

/** A door in the front of a house, `z` from its middle. */
const door = (z) => [box(0.26, 0.36, 0.025, 0.008, '#4a3428', [0, 0.18, z]), nub([0.08, 0.17, z + 0.02], [0.022, 0.022, 0.014], '#ffd23e')];

function straw() {
  const parts = [cyl(0.31, 0.36, 0.4, '#f0cf6a', [0, 0.2, 0], 12)];
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * PI * 2;
    parts.push(rod([[Math.cos(a) * 0.36, 0.02, Math.sin(a) * 0.36], [Math.cos(a) * 0.31, 0.4, Math.sin(a) * 0.31]], 0.012, '#c99a35', 3));
  }
  parts.push(cone(0.46, 0.4, '#e0b648', [0, 0.6, 0], 12), nub([0, 0.82, 0], [0.05, 0.06, 0.05], '#c99a35'), ...door(0.34));
  return mesh(parts);
}

function sticks() {
  const parts = [box(0.64, 0.46, 0.44, 0.02, '#a5713f', [0, 0.23, 0])];
  for (let i = 0; i < 9; i++) parts.push(rod([[-0.3 + i * 0.075, 0.01, 0.228], [-0.28 + i * 0.075, 0.47, 0.228]], 0.02, i % 2 ? '#c78d5c' : '#7d5028', 5));
  parts.push(gable(0.82, 0.34, 0.54, '#8a5a34', 0.46), ...door(0.24));
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {
    parts.push(rod([[s * (0.05 + k * 0.09), 0.8 - k * 0.085, 0.28], [s * (0.14 + k * 0.09), 0.74 - k * 0.085, 0.28]], 0.016, '#c78d5c', 4));
  }
  return mesh(parts);
}

function stone() {
  const parts = [box(0.66, 0.5, 0.46, 0.02, '#aeb4bf', [0, 0.25, 0])];
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 4; i++) {
      const x = -0.24 + i * 0.16 + (row % 2 ? 0.05 : -0.02);
      parts.push(box(0.13, 0.095, 0.03, 0.02, (row + i) % 2 ? '#959ca8' : '#c3c8d0', [x, 0.08 + row * 0.12, 0.232]));
    }
  }
  parts.push(gable(0.84, 0.36, 0.56, '#d3534a', 0.5), box(0.11, 0.22, 0.11, 0.012, '#959ca8', [0.2, 0.82, -0.05]), ...door(0.252));
  return mesh(parts);
}


/* ------------------------------------------------------------------ what flies */

const note = () => mesh([ball([0, 0, 0], [0.05, 0.036, 0.036], INK), rod([[0.042, 0, 0], [0.042, 0.19, 0]], 0.011, INK, 4),
  rod([[0.042, 0.19, 0], [0.105, 0.135, 0]], 0.014, INK, 4)]);

const puff = () => mesh([ball([0, 0, 0], [0.085, 0.07, 0.085], '#ffffff'), ball([-0.07, -0.02, 0], [0.05, 0.045, 0.05], '#ffffff'),
  ball([0.06, 0.04, 0], [0.045, 0.04, 0.045], '#e8f6fb')]);

const straws = () => mesh(Array.from({ length: 6 }, (_, i) => {
  const [x, y, z] = [((i * 37) % 11) / 40 - 0.12, ((i * 53) % 13) / 40 - 0.15, ((i * 29) % 7) / 40 - 0.08];
  return rod([[x, y, z], [x - 0.09, y + 0.05 - (i % 3) * 0.04, z]], 0.014, '#e0b648', 3);
}));

/** The donkey a little smaller, so that the tower stays under the top of the board. */
function small(object) {
  object.scale.setScalar(0.88);
  return object;
}

/** A little house small enough to leave room beside it. */
function smaller(object) {
  object.scale.setScalar(0.84);
  return object;
}

const SHAPES = {
  turnip, mound, window: windowFrame, glow, ...Object.fromEntries(SWUNG.map((_, k) => [`shutters${k}`, () => shutters(k)])),
  donkey: () => small(donkey(false)), bray: () => small(donkey(true)),
  straw: () => smaller(straw()), sticks: () => smaller(sticks()), stone: () => smaller(stone()), note, puff, straws,
};

export default {
  name: 'tale-props', set: 'story-corner', live: true, outline: false, ride: { big: 2, keep: 500 }, frames: {},
  shapes: Object.fromEntries(Object.entries(SHAPES).map(([name, make]) => [name, () => group(make())])),
};
