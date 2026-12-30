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
import { look, serving, sweep, wave, yawn } from './poses.js';
import { WALK } from '../../../src/render/crowd/looks.js';

const CLOTH = role('car2');
const EDGE = role('car2', 'dark');
const PAPER = '#fff8ea';
/** The band of the cook's hat of who works here: the hat stands out over every counter, where the apron hardly shows. */
const BAND = role('car2', 'dark');

/** Half as wide as the apron is, and how high over the hips its hem hangs. */
const WIDE = 0.078;
const HEM = -0.012;
/** The straps go up from it to the neck: from here to here aside of the middle. */
const STRAP = [0.044, 0.064];

/** A corner between two others, `u` of the way: place and normal, three numbers each. */
const between = (a, b, u) => a.map((v, k) => v + (b[k] - v) * u);

/** A polygon cut in two where its number `axis` is `at`: what lies under it and what lies over it. */
function cut(corners, axis, at) {
  const under = [], over = [];
  corners.forEach((a, i) => {
    const b = corners[(i + 1) % corners.length];
    const [p, q] = [a[axis] - at, b[axis] - at];
    if (p <= 0) under.push(a);
    if (p >= 0) over.push(a);
    if (p * q < 0) {
      const c = between(a, b, p / (p - q));
      under.push(c);
      over.push(c);
    }
  });
  return [under, over].filter((side) => side.length > 2);
}

/**
 * The body with the apron and its straps painted on its front, between the legs and the chin: it fits every animal. It is cut out of the
 * body itself. A cloth of its own just before it is torn by the belly as soon as either has fewer triangles, which who
 * rides along sees from close by.
 */
function clothed(animal) {
  const high = animal.neck[1] * 0.72;
  let front = 0;
  const [cloth, edge] = [CLOTH, EDGE].map((colour) => {
    const dyed = paintFlat(new THREE.PlaneGeometry(1, 1), colour);
    return { colour: [...dyed.getAttribute('color').array.slice(0, 3)], slot: dyed.getAttribute('slot').array[0] };
  });
  const parts = animal.torso().map((part) => {
    const flat = part.index ? part.toNonIndexed() : part;
    const [place, normal, colour, slots] = ['position', 'normal', 'color', 'slot'].map((name) => flat.getAttribute(name));
    const out = { position: [], normal: [], color: [], slot: [] };
    for (let i = 0; i < place.count; i += 3) {
      const corner = (k) => [place.getX(k), place.getY(k), place.getZ(k), normal.getX(k), normal.getY(k), normal.getZ(k)];
      let pieces = [[corner(i), corner(i + 1), corner(i + 2)]];
      const lines = [[1, HEM], [1, high], ...[WIDE, ...STRAP].flatMap((x) => [[0, -x], [0, x]])];
      for (const [axis, at] of lines) pieces = pieces.flatMap((piece) => cut(piece, axis, at));
      for (const piece of pieces) {
        const [x, y, z] = [0, 1, 2].map((k) => piece.reduce((sum, c) => sum + c[k], 0) / piece.length);
        const before = z > 0.012;
        const strap = before && y > high && Math.abs(x) > STRAP[0] && Math.abs(x) < STRAP[1];
        const worn = strap ? edge : before && Math.abs(x) < WIDE && y > HEM && y < high ? cloth : null;
        if (worn && y < high * 0.55) front = Math.max(front, z);
        for (let k = 1; k + 1 < piece.length; k++) {
          for (const c of [piece[0], piece[k], piece[k + 1]]) {
            out.position.push(...c.slice(0, 3));
            out.normal.push(...c.slice(3));
            out.color.push(...(worn ? worn.colour : [colour.getX(i), colour.getY(i), colour.getZ(i)]));
            out.slot.push(worn ? worn.slot : slots?.getX(i) ?? 0);
          }
        }
      }
    }
    const g = new THREE.BufferGeometry();
    for (const [name, values] of Object.entries(out)) g.setAttribute(name, new THREE.Float32BufferAttribute(values, name === 'slot' ? 1 : 3));
    return g;
  });
  return { parts, front: front + 0.004, high };
}

function apron(animal) {
  const { front, high } = clothed(animal);
  return [
    box(0.07, 0.034, 0.012, 0.005, EDGE, [0, high * 0.3, front + 0.004]),
    nub([0.018, high * 0.3 + 0.016, front + 0.008], [0.008, 0.018, 0.006], PAPER),
  ];
}

/** A cook's hat with a dark band, on top of the head: a shape that no visitor wears. */
const cookHat = (animal) => [
  cyl(0.056, 0.056, 0.024, BAND, [0, animal.top - 0.012, 0.02], 8),
  cyl(0.06, 0.05, 0.056, PAPER, [0, animal.top + 0.028, 0.02], 8),
  ball([0, animal.top + 0.072, 0.02], [0.082, 0.046, 0.082], PAPER),
];

/** The animal with something else on its head and an apron on, of which `hat` are the parts of the first. */
export const inApron = (animal, hat) => ({
  ...animal,
  torso: () => clothed(animal).parts,
  wear: { ...animal.wear, apron: () => apron(animal) },
  tuft: () => [...(animal.tuft?.() ?? []), ...hat()],
});

/** The animal as a friend. `mouth`: open, for a yawn. */
export function asFriend(animal, mouth = false) {
  const { c, r } = animal.face;
  return inApron(animal, () => [
    ...cookHat(animal),
    ...(mouth ? [nub([0, c[1] - r[1] * 0.5, c[2] + r[2] * 1.08], [0.024, 0.03, 0.014], INK)] : []),
  ]);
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
  // a friend walks as the visitors of its kind do
  const steps = WALK[animal.name].frames;
  const picture = (pose, turn, who = worker) => turned(who, pose, 'apron', turn);
  const frames = {};
  WAYS.forEach((turn, d) => {
    frames[`stand.${d}`] = () => picture(stance(), turn);
    for (let k = 0; k < steps; k++) frames[`walk.${d}.${k}`] = () => picture(animal.walk(k / steps), turn);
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

/** Who runs a stall. */
export const FRIENDS = [rabbit, hedgehog, penguin, mouse, mole, duck];

export default FRIENDS.map(friend);
