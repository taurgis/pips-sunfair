/**
 * @file The friends of Pip who run a stall: each of the six kinds in the form it has as a visitor, with an apron and a
 * cook's hat instead of cap, scarf or pack, so that nobody takes a friend for a visitor (docs/behaviour.md section 10).
 * The names of the frames are read by src/render/crowd/friends.js.
 */
import * as THREE from 'three';
import { INK, ball, box, cyl, group, mesh, nub, paintFlat, rod, role } from '../../kit/index.js';
import { shaped, stance, turned } from '../animals/form.js';
import { duck } from '../animals/duck.js';
import { hedgehog } from '../animals/hedgehog.js';
import { mole } from '../animals/mole.js';
import { mouse } from '../animals/mouse.js';
import { penguin } from '../animals/penguin.js';
import { rabbit } from '../animals/rabbit.js';
import { look, serving, sweep, walk, wave, yawn } from './poses.js';
import { WALK } from '../../../src/render/crowd/looks.js';

const CLOTH = role('car2');
const EDGE = role('car2', 'dark');
const PAPER = '#fff8ea';
/** The band of the cook's hat of who works here: the hat stands out over every counter, where the apron hardly shows. */
const BAND = role('car2', 'dark');

/** The front of the body between the legs and the chin, a little further out: it fits every animal. */
function bib(animal) {
  const out = [];
  const low = -0.012;
  const high = animal.neck[1] * 0.72;
  const [a, b, c, n] = [0, 1, 2, 3].map(() => new THREE.Vector3());
  let front = 0;
  for (const part of animal.torso()) {
    const flat = part.index ? part.toNonIndexed() : part;
    const at = flat.getAttribute('position');
    for (let i = 0; i < at.count; i += 3) {
      [a, b, c].forEach((v, k) => v.fromBufferAttribute(at, i + k));
      n.subVectors(b, a).cross(c.clone().sub(a)).normalize();
      const y = (a.y + b.y + c.y) / 3;
      const x = (a.x + b.x + c.x) / 3;
      if (n.z < 0.42 || y < low || y > high || Math.abs(x) > 0.078) continue;
      for (const v of [a, b, c]) out.push(v.x + n.x * 0.012, v.y + n.y * 0.012, v.z + n.z * 0.012);
      if (y < high * 0.55) front = Math.max(front, (a.z + b.z + c.z) / 3 + 0.012);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
  g.computeVertexNormals();
  return { cloth: paintFlat(g, CLOTH), front, high };
}

function apron(animal) {
  const { cloth, front, high } = bib(animal);
  const strap = (s) => rod([[0.048 * s, high - 0.008, front * 0.82], [0.066 * s, animal.neck[1] - 0.008, front * 0.5]], 0.009, EDGE, 4);
  return [
    cloth,
    box(0.07, 0.034, 0.012, 0.005, EDGE, [0, high * 0.3, front + 0.004]),
    nub([0.018, high * 0.3 + 0.016, front + 0.008], [0.008, 0.018, 0.006], PAPER),
    strap(1),
    strap(-1),
  ];
}

/** A cook's hat with a dark band, on top of the head: a shape that no visitor wears. */
const cookHat = (animal) => [
  cyl(0.056, 0.056, 0.024, BAND, [0, animal.top - 0.012, 0.02], 8),
  cyl(0.06, 0.05, 0.056, PAPER, [0, animal.top + 0.028, 0.02], 8),
  ball([0, animal.top + 0.072, 0.02], [0.082, 0.046, 0.082], PAPER),
];

/** The animal as a friend. `mouth`: open, for a yawn. */
function asFriend(animal, mouth = false) {
  const { c, r } = animal.face;
  return {
    ...animal,
    wear: { ...animal.wear, apron: () => apron(animal) },
    tuft: () => [
      ...(animal.tuft?.() ?? []),
      ...cookHat(animal),
      ...(mouth ? [nub([0, c[1] - r[1] * 0.5, c[2] + r[2] * 1.08], [0.024, 0.03, 0.014], INK)] : []),
    ],
  };
}

/** A broom in the paws, its bristles on the ground to the left or the right. */
const broom = (k) => {
  const x = k ? 0.085 : -0.085;
  return [
    rod([[-x * 0.3, 0.3, 0.1], [x, 0.045, 0.24]], 0.011, '#8a5a34', 4),
    box(0.11, 0.05, 0.05, 0.012, '#ffd23e', [x, 0.028, 0.245]),
    box(0.116, 0.018, 0.056, 0.005, '#c78d5c', [x, 0.056, 0.243]),
  ];
};

/** The four ways along the paths, by the name in a frame: +x, +z, -x, -z, as turns from +z. */
const WAYS = [0.25, 0, 0.75, 0.5];
/** How far a friend turns to the one who buys at the left, the middle and the right of the counter. */
export const SIDES = Object.freeze({ l: -0.097, m: 0, r: 0.097 });

function friend(animal) {
  const worker = asFriend(animal);
  // a kind with a walk of its own walks as its visitors do
  const gait = WALK[animal.name];
  const steps = gait?.frames ?? 8;
  const going = (p) => (gait ? animal.walk(p) : walk(animal.name, p));
  const picture = (pose, turn, who = worker) => turned(who, pose, 'apron', turn);
  const frames = {};
  WAYS.forEach((turn, d) => {
    frames[`stand.${d}`] = () => picture(stance(), turn);
    for (let k = 0; k < steps; k++) frames[`walk.${d}.${k}`] = () => picture(going(k / steps), turn);
  });
  for (const [side, turn] of Object.entries(SIDES)) {
    if (turn) frames[`serve.${side}.h`] = () => picture(serving().r, turn / 2);
    for (const step of Object.keys(serving())) frames[`serve.${side}.${step}`] = () => picture(serving()[step], turn);
  }
  for (const k of [0, 1]) {
    frames[`yawn.${k}`] = () => picture(yawn(k), 0, asFriend(animal, k === 1));
    frames[`wave.${k}`] = () => picture(wave(k), 0);
    frames[`look.${k}`] = () => picture(look(k), 0);
    frames[`sweep.${k}`] = () => group(picture(sweep(k), 0), mesh(broom(k)));
  }
  return {
    name: `friend-${animal.name}`,
    // a friend stands at a stall, and is loaded with what stands there (docs/architecture.md section 8)
    set: 'common',
    outline: false,
    frames,
    shapes: { stand: () => shaped(worker, stance(), 'apron') },
    ride: { big: 0.6 },
  };
}

export default [rabbit, hedgehog, penguin, mouse, mole, duck].map(friend);
