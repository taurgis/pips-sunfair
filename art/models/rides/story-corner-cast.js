/**
 * @file Who plays on the stage of the story corner: our own animals, some in a costume (docs/rides/story-corner.md).
 * One shape for each of them in each posture, drawn live; `<who>.<posture>` is its name. A costume is a hood over the
 * back and the top of the head, so that the own face stays, a suit over the body and, where the animal has one, a tail.
 */
import * as THREE from 'three';
import { ball, donut, group, mesh, nub, rod, INK } from '../../kit/index.js';
import { paintFlat } from '../../kit/colour.js';
import { duck } from '../animals/duck.js';
import { shaped, stance } from '../animals/form.js';
import { hedgehog } from '../animals/hedgehog.js';
import { mole } from '../animals/mole.js';
import { mouse } from '../animals/mouse.js';
import { penguin } from '../animals/penguin.js';
import { sit } from '../animals/poses.js';
import { rabbit } from '../animals/rabbit.js';

const animals = { rabbit, mouse, mole, duck, penguin, hedgehog };
const PI = Math.PI;

/* ------------------------------------------------------------------ postures, the same for all of them */

const walking = (animal, k) => animal.walk(k / 4);

function arms(forward, out) {
  const pose = stance();
  pose.arms.forward = [forward, forward];
  pose.arms.out = [out, out];
  return pose;
}

/** Both paws ahead, on the one in front or on the leaves of the turnip. */
function pull(height, ahead) {
  const pose = stance();
  pose.paws = [[-0.06, height, ahead], [0.06, height, ahead]];
  pose.feet.ahead = [0.05, -0.02];
  pose.head.nod = 0.1;
  pose.eyes = 'shut';
  return pose;
}

/** On its bottom with the legs ahead, after the plop. */
function bottom(animal) {
  const pose = sit(animal);
  pose.lean = -0.55;
  pose.arms.out = [2, 2];
  pose.arms.forward = [0.4, 0.4];
  pose.feet.up = pose.feet.up.map((up) => up + 0.035);
  pose.eyes = 'shut';
  return pose;
}

const wave = (up) => {
  const pose = stance();
  pose.arms.out = [0.2, up];
  return pose;
};

/** Chin up, mouth to the sky. */
function sing(out) {
  const pose = arms(0, out);
  pose.head.nod = -0.3;
  pose.eyes = 'shut';
  return pose;
}

/** The whole body forward, cheeks out: blowing. */
function blow() {
  const pose = arms(-0.9, 0.5);
  pose.lean = 0.35;
  pose.head.nod = -0.2;
  pose.eyes = 'shut';
  return pose;
}

/* ------------------------------------------------------------------ costumes */

/** A cone with its foot at [x, y, z], leaning `tilt` to the side. */
function spike([x, y, z], tilt, r, height, colour, sides = 6) {
  const g = new THREE.ConeGeometry(r, height, sides).translate(0, height / 2, 0).rotateZ(tilt).translate(x, y, z).toNonIndexed();
  g.computeVertexNormals();
  return paintFlat(g, colour);
}

const SIDES = [-1, 1];

/**
 * For each costume: its colour, the ears on the head (`side`, the head's half width, its top, the middle), the nose on
 * the face (how far it comes, how high) and a tail at the back of the body (where the hips are).
 */
const COSTUMES = {
  dog: {
    colour: '#b0713d',
    ears: (s, rx, top, z) => [ball([s * (rx + 0.028), top - 0.1, z + 0.02], [0.038, 0.11, 0.055], '#6b3a1e', { rot: [0, 0, s * 0.25] })],
    nose: (z, y) => [ball([0, y - 0.004, z + 0.035], [0.05, 0.038, 0.06], '#f2d9b8'), nub([0, y + 0.018, z + 0.095], [0.022, 0.018, 0.014], INK)],
    tail: () => [rod([[0, 0.02, -0.08], [0, 0.07, -0.16], [0, 0.14, -0.18]], 0.022, '#6b3a1e', 6)],
  },
  cat: {
    colour: '#f0983a',
    ears: (s, rx, top, z) => [spike([s * rx * 0.55, top - 0.022, z], -s * 0.35, 0.055, 0.12, '#f0983a'),
      spike([s * rx * 0.55, top - 0.01, z + 0.02], -s * 0.35, 0.028, 0.07, '#ffc3d0')],
    nose: (z, y) => SIDES.flatMap((s) => [0, 1].map((k) => rod([[s * 0.025, y - k * 0.014, z + 0.012], [s * 0.13, y + 0.014 - k * 0.04, z + 0.004]],
      0.0045, INK, 2))),
    tail: () => [rod([[0, 0.0, -0.09], [0, 0.04, -0.19], [0, 0.16, -0.22], [0.02, 0.23, -0.18]], 0.022, '#f0983a', 10)],
  },
  pig: {
    colour: '#ff9db0',
    ears: (s, rx, top, z) => [spike([s * rx * 0.6, top - 0.03, z + 0.01], -s * 0.75, 0.048, 0.08, '#ff7f98', 4)],
    nose: (z, y) => [paintFlat(new THREE.CylinderGeometry(0.05, 0.05, 0.045, 14).rotateX(PI / 2).translate(0, y, z + 0.022), '#ff7f98'),
      ...SIDES.map((s) => nub([s * 0.018, y, z + 0.048], [0.009, 0.014, 0.005], '#8a3f55'))],
    tail: () => [donut(0.035, 0.012, '#ff7f98', [0, 0.04, -0.13], [0, PI / 2, 0], PI * 1.7, 20)],
  },
  wolf: {
    colour: '#5a6272',
    ears: (s, rx, top, z) => [spike([s * rx * 0.55, top - 0.03, z], -s * 0.22, 0.055, 0.14, '#5a6272'),
      spike([s * rx * 0.55, top - 0.015, z + 0.025], -s * 0.22, 0.026, 0.085, '#d9d4cb')],
    nose: (z, y) => [ball([0, y, z + 0.055], [0.046, 0.034, 0.1], '#aeb4bf'), nub([0, y + 0.022, z + 0.15], [0.022, 0.018, 0.016], INK),
      ...SIDES.map((s) => ball([s * 0.062, y - 0.012, z - 0.012], [0.042, 0.036, 0.03], '#aeb4bf'))],
    tail: () => [ball([0, 0.05, -0.17], [0.06, 0.06, 0.13], '#5a6272', { rot: [-0.6, 0, 0] }),
      ball([0, 0.12, -0.27], [0.042, 0.042, 0.06], '#d9d4cb', { rot: [-0.6, 0, 0] })],
  },
};

/** A figure in a pose, dressed in a costume. */
function dressed(name, costume, pose) {
  const animal = animals[name];
  const f = shaped(animal, pose, 'scarf');
  const { colour, ears, nose, tail } = COSTUMES[costume];
  const skull = f.getObjectByName('skull');
  // the own ears go under the hood
  for (const part of [...skull.children]) if (part.isGroup && Math.abs(part.position.x) > 0.01) skull.remove(part);
  const { c, r } = animal.face;
  const shell = new THREE.SphereGeometry(1, 16, 10, 0, PI * 2, 0, PI * 0.62);
  shell.rotateX(-0.75);
  shell.scale(r[0] * 1.09, r[1] * 1.12, r[2] * 1.1);
  shell.translate(c[0], c[1] + 0.004, c[2] - 0.008);
  const flat = shell.toNonIndexed();
  flat.computeVertexNormals();
  const top = c[1] + r[1];
  skull.add(mesh([paintFlat(flat, colour), ...SIDES.flatMap((s) => ears(s, r[0], top, c[2])), ...nose(c[2] + r[2], c[1] - r[1] * 0.2)]));
  const [, high, ahead] = animal.shoulder;
  f.children[0].add(mesh([ball([0, high * 0.55, ahead * 0.5], [0.105, high * 0.66, 0.1], colour), ...tail()]));
  return f;
}

/** The rooster: the duck with a comb, a wattle and long tail feathers. */
function rooster(pose) {
  const f = shaped(duck, pose, 'scarf');
  const { c, r } = duck.face;
  const top = c[1] + r[1];
  f.getObjectByName('skull').add(mesh([
    ...[0, 1, 2].map((i) => ball([0, top + 0.035 + (i === 1 ? 0.025 : 0), c[2] + 0.04 - i * 0.055], [0.022, 0.06, 0.036], '#e5484d')),
    ball([0, c[1] - r[1] * 0.55, c[2] + r[2] - 0.002], [0.016, 0.03, 0.012], '#e5484d'),
  ]));
  const feathers = ['#2f6f66', '#c2562f', '#2b4b7a'].map((colour, i) =>
    rod([[0, 0.14, -0.07], [(i - 1) * 0.05, 0.3 + i * 0.015, -0.17], [(i - 1) * 0.085, 0.22, -0.25]], 0.024, colour, 8));
  return group(f, mesh(feathers));
}

/* ------------------------------------------------------------------ the shapes */

const walks = (make, animal) => Object.fromEntries([0, 1, 2, 3].map((k) => [`walk${k}`, () => make(walking(animal, k))]));

/** The postures of one player, as `<name>.<posture>`. */
const player = (name, make, postures) => Object.fromEntries(Object.entries({
  stand: () => make(stance()),
  ...walks(make, animals[name]),
  ...Object.fromEntries(Object.entries(postures).map(([posture, pose]) => [posture, () => make(pose())])),
}).map(([posture, shape]) => [`${name}.${posture}`, shape]));

/** As they are, with a scarf: the four who pull at the turnip. */
const pullers = [['mole', 0.3], ['rabbit', 0.2], ['duck', 0.2], ['mouse', 0.19]].map(([name, height], i) => player(
  name, (pose) => shaped(animals[name], pose, i % 2 ? 'cap' : 'scarf'), {
    reach: () => arms(0.8, 0.1),
    pull: () => pull(height, i ? 0.19 : 0.22),
    sit: () => bottom(animals[name]),
    wave0: () => wave(2.2),
    wave1: () => wave(1.7),
  }));

/** The musicians on the donkey: dog, cat and rooster. */
/** A little smaller, so that four on top of each other stay under the top of the board. */
const small = (object) => {
  const g = group(object);
  object.scale.setScalar(0.86);
  return g;
};

const singing = (name, make) => player(name, (pose) => small(make(pose)), { sing: () => sing(0.6), loud: () => sing(1.6) });
const musicians = [
  singing('penguin', (pose) => dressed('penguin', 'dog', pose)),
  singing('mouse', (pose) => dressed('mouse', 'cat', pose)),
  singing('duck', rooster),
];

/** The three pigs and the wolf. */
const pigs = [
  ...['mouse', 'hedgehog', 'penguin'].map((name) => player(name, (pose) => dressed(name, 'pig', pose), { cheer: () => arms(0, 2.1) })),
  player('mole', (pose) => dressed('mole', 'wolf', pose), { blow, sit: () => bottom(mole) }),
];

const cast = (name, groups) => ({
  name, set: 'story-corner', live: true, outline: false, ride: { big: 0.75, cap: [600] }, frames: {},
  shapes: Object.assign({}, ...groups),
});

export default [cast('tale-pullers', pullers), cast('tale-musicians', musicians), cast('tale-pigs', pigs)];
