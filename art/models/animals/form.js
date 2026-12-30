/**
 * @file The form of a visitor that walks upright: two legs with a joint, a body on the hips, a head on a neck and two
 * arms or wings. An animal gives its shapes and its measures; a pose gives only numbers (poses.js, the gait of the
 * animal). Sizes are in tiles, the model stands on y = 0 and looks at +z.
 *
 * A leg is never drawn out: it swings from the hip and bends at its joint (`bend` 1: a knee to the front, -1: a
 * joint to the back, as in a bird). The arm that holds something is the same: two bones of fixed length. A body on
 * the ground is at most 0.30 wide (two rows are 0.30 apart); a head, ears or a tail may stand a little wider.
 */
import * as THREE from 'three';
import { group, head, mesh, nub, rod } from '../../kit/index.js';
import { pixelEyes, roundEyes } from './eyes.js';

/**
 * Where everything is, for one picture. Angles in radians.
 * `y`: how far the hips come up or down; `x`, `z`: shifted to the side and to the front; `spread`: how far each hip
 * goes out. `lean`: the body forward, `roll`: to its left, `twist`: about its axis. `head`: nod (forward), turn, tilt,
 * drop. `ears`: back, apart (added to how they stand). `arms`: for each side how far forward and how far out.
 * `flung`: both arms or wings thrown out instead, this far up from straight down, or null.
 * `paws`: where each paw holds something, [x, height, z] on the model, or null where the arm hangs; `elbow`: which way
 * the elbows point then, [out, up, ahead].
 * `feet`: for each side where the ankle is, [to the side from the hip, height of the sole, to the front of the hip],
 * and how far the toes point down. `knee`: which way the joints point, [out, up, ahead], or null as the animal stands.
 * @typedef {{
 *   x: number, y: number, z: number, spread: number, lean: number, roll: number, twist: number,
 *   head: { nod: number, turn: number, tilt: number, drop: number },
 *   ears: { back: [number, number], apart: number },
 *   arms: { forward: [number, number], out: [number, number] },
 *   flung: number|null,
 *   paws: ([number, number, number]|null)[]|null,
 *   elbow: [number, number, number],
 *   feet: { side: [number, number], up: [number, number], ahead: [number, number], point: [number, number] },
 *   knee: [number, number, number]|null,
 *   tail: { up: number, wag: number },
 *   eyes: 'open'|'shut',
 * }} Pose
 */

/** @returns {Pose} standing still */
export const stance = () => ({
  x: 0, y: 0, z: 0, spread: 0, lean: 0, roll: 0, twist: 0,
  head: { nod: 0, turn: 0, tilt: 0, drop: 0 },
  ears: { back: [0, 0], apart: 0 },
  arms: { forward: [0, 0], out: [0, 0] },
  flung: null,
  paws: null,
  elbow: [1, -0.5, 0],
  feet: { side: [0, 0], up: [0, 0], ahead: [0, 0], point: [0, 0] },
  knee: null,
  tail: { up: 0, wag: 0 },
  eyes: 'open',
});

/** The three things that tell one rabbit from another. Each has another outline; paint changes its colour. */
export const LOOKS = Object.freeze(['cap', 'scarf', 'pack']);

/** Left is -x for a figure that looks to +z from in front: index 0 is at -x, 1 at +x. */
const SIDE = [-1, 1];

/**
 * The joint of a limb of two bones from `from` to `to` ([x, height, z]), bent towards `bend`. Where `to` is too far the
 * limb is straight and ends short of it: the bones keep their length.
 * @returns {{ joint: number[], end: number[] }}
 */
export function jointOf(from, to, upper, lower, bend) {
  const a = new THREE.Vector3(...from);
  const along = new THREE.Vector3(...to).sub(a);
  const far = along.length();
  const reach = Math.min(Math.max(far, Math.abs(upper - lower) + 1e-6), upper + lower);
  along.normalize();
  const first = (upper * upper - lower * lower + reach * reach) / (2 * reach);
  const off = new THREE.Vector3(...bend);
  off.addScaledVector(along, -off.dot(along)).normalize();
  const joint = a.clone().addScaledVector(along, first).addScaledVector(off, Math.sqrt(Math.max(0, upper * upper - first * first)));
  return { joint: joint.toArray(), end: a.addScaledVector(along, reach).toArray() };
}

/** Where hip, joint and ankle of leg `i` are: [x, y, z] each. `wanted`: where the pose asks the ankle to be. */
export function legOf(animal, pose, i) {
  const s = SIDE[i];
  const { hip, leg } = animal;
  // the hip rides on the body: it goes up, to the side and round with it
  const x = (hip.x + pose.spread) * s + pose.x + Math.sin(pose.roll) * -hip.y * 0.3;
  const top = [x, hip.y + pose.y - Math.sin(pose.roll) * hip.x * s, hip.z + pose.z];
  const wanted = [hip.x * s + pose.feet.side[i] * s, leg.sole + pose.feet.up[i], hip.z + pose.feet.ahead[i]];
  const bend = pose.knee ? [pose.knee[0] * s, pose.knee[1], pose.knee[2]] : [0, 0, leg.bend];
  const { joint, end } = jointOf(top, wanted, leg.upper, leg.lower, bend);
  return { hip: top, joint, ankle: end, wanted };
}

/** Where shoulder, elbow and paw of arm `i` are while it holds something: [x, y, z] each. */
export function armOf(animal, pose, i) {
  const s = SIDE[i];
  const [x, y, z] = animal.shoulder;
  const turn = new THREE.Euler(pose.lean, pose.twist, pose.roll, 'YXZ');
  const at = new THREE.Vector3(x * s, y, z).applyEuler(turn);
  const top = [at.x + pose.x, at.y + animal.hip.y + pose.y, at.z + animal.hip.z + pose.z];
  const { upper, lower } = animal.reach;
  // as a rule the elbow goes out and down, clear of the big head
  const { joint, end } = jointOf(top, pose.paws[i], upper, lower, [pose.elbow[0] * s, pose.elbow[1], pose.elbow[2]]);
  return { shoulder: top, joint, paw: end, wanted: pose.paws[i] };
}

/** A group at `at`, turned by `turn` = [nod, turn, tilt] in that order of effect. */
function pivot(at, turn, ...parts) {
  const g = group(...parts);
  g.position.set(...at);
  g.rotation.order = 'YXZ';
  g.rotation.set(...turn);
  return g;
}

const ball3 = (at, r, colour) => nub(at, [r, r, r], colour);

/** Two rods with a round joint and end. */
const limb = (from, mid, to, r, colour) => [
  rod([from, mid], r, colour, 4), rod([mid, to], r * 0.9, colour, 4), ball3(mid, r, colour), ball3(to, r * 0.9, colour),
];

function legMesh(animal, pose, i) {
  const at = legOf(animal, pose, i);
  const { thick, colour } = animal.leg;
  const foot = pivot(at.ankle, [pose.feet.point[i], (animal.toeIn ?? 0) * -SIDE[i], 0], animal.foot(SIDE[i]));
  foot.name = `foot${i}`;
  // parts 1 and 2 of a shape for the ride: it makes them walk
  foot.userData.part = i + 1;
  return group(mesh(limb(at.hip, at.joint, at.ankle, thick, colour)), foot);
}

/** The arms that hold something, on the model itself. */
function holding(animal, pose) {
  // `hand`: the colour of the paw where it is not that of the arm
  const { thick, colour, paw, hand = colour } = animal.reach;
  return mesh(SIDE.flatMap((_, i) => {
    if (!pose.paws[i]) return [];
    const at = armOf(animal, pose, i);
    return [...limb(at.shoulder, at.joint, at.paw, thick, colour), ball3(at.paw, paw, hand)];
  }));
}

/** The head with ears and hat, on the neck. */
function headOf(animal, pose, look) {
  const skull = group(mesh(animal.head()));
  skull.name = 'skull';
  if (animal.ear) {
    SIDE.forEach((s, i) => {
      const { at, apart, back } = animal.ear;
      skull.add(pivot([at[0] * s, at[1], at[2]], [-(back + pose.ears.back[i]), 0, -(apart + pose.ears.apart) * s], animal.ear.shape(s)));
    });
  }
  if (look === 'cap') skull.add(mesh(animal.wear.cap()));
  else if (animal.tuft) skull.add(mesh(animal.tuft()));
  if (animal.headwear) skull.add(mesh(animal.headwear()));
  skull.add(head(0, animal.top, 0.01));
  const [x, y, z] = animal.neck;
  return pivot([x, y - pose.head.drop, z], [pose.head.nod, pose.head.turn, pose.head.tilt], skull);
}

/** The body on the hips: belly, tail, arms, what is worn, and the head. */
function torso(animal, pose, look) {
  const body = group(mesh(animal.torso()));
  if (animal.tail) body.add(pivot(animal.tail.at, [pose.tail.up, pose.tail.wag, 0], mesh(animal.tail.shape())));
  SIDE.forEach((s, i) => {
    if (pose.paws?.[i]) return;
    const [x, y, z] = animal.shoulder;
    // a thrown arm or a spread wing is longer and broader than one that hangs
    const flung = pose.flung !== null;
    const turn = flung ? [0, 0, pose.flung * s] : [-pose.arms.forward[i], 0, pose.arms.out[i] * s];
    const arm = pivot([x * s, y, z], turn, flung && animal.flung ? animal.flung(s) : animal.arm(s));
    arm.name = `arm${i}`;
    body.add(arm);
  });
  if (look !== 'cap') body.add(mesh(animal.wear[look]()));
  body.add(headOf(animal, pose, look));
  return pivot([pose.x, animal.hip.y + pose.y, animal.hip.z + pose.z], [pose.lean, pose.twist, pose.roll], body);
}

/** One visitor in one pose, looking to +z. `look`: one of `LOOKS`. Without eyes. */
export function figure(animal, pose, look) {
  const f = group(torso(animal, pose, look), legMesh(animal, pose, 0), legMesh(animal, pose, 1));
  if (pose.paws) f.add(holding(animal, pose));
  // what a guest holds that reaches the ground, such as a walking stick
  if (pose.stick) f.add(mesh(animal.prop(pose.stick)));
  return f;
}

/** Lets the light fall more evenly: every face leans a little upwards, so that only what looks down is in shade. */
function calm(object, lean) {
  const n = new THREE.Vector3();
  object.traverse((o) => {
    if (!o.isMesh) return;
    const normal = o.geometry.attributes.normal;
    for (let i = 0; i < normal.count; i++) {
      n.fromBufferAttribute(normal, i);
      n.y += lean;
      n.normalize();
      normal.setXYZ(i, n.x, n.y, n.z);
    }
  });
}

/** The picture of a figure that looks `turn` of the way round: 0 to +z, a quarter to +x. */
export function turned(animal, pose, look, turn) {
  const f = figure(animal, pose, look);
  f.rotation.y = turn * Math.PI * 2;
  calm(f, animal.calm);
  const picture = group(f);
  picture.updateMatrixWorld(true);
  const eyes = pixelEyes(f.getObjectByName('skull'), animal.face, pose.eyes === 'shut');
  if (eyes) picture.add(eyes);
  return picture;
}

/** The figure as a shape for the ride, looking to +z, with round eyes. `eyes`: how they are made (eyes.js). */
export function shaped(animal, pose, look, eyes = roundEyes) {
  const f = figure(animal, pose, look);
  calm(f, animal.calm);
  f.getObjectByName('skull').add(eyes(animal.face, pose.eyes === 'shut'));
  return f;
}
