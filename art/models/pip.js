/**
 * @file Pip in his park: the fox on four legs of Pip's Burrow, in every posture that he has here, and his shapes for the
 * ride. The names of the frames are read by src/render/pip/frames.js. A way `d` is +x, +z, -x, -z.
 */
import * as THREE from 'three';
import { FUR } from 'pips-engine/fox/coat.js';
import { HEAD_CENTRE, HEAD_SCALE, restJoints } from 'pips-engine/fox/rig.js';
import { blob, surfaceZ } from 'pips-engine/look/geo.js';
import { INK } from 'pips-engine/look/ink.js';
import { ball, cone, cyl, group, head, mesh } from '../kit/index.js';
import { createFigure, SIZE } from './pip/figure.js';
import {
  binning, crouching, pointing, sitting, STEPS, TURNED, UNIT, walking, waving,
} from './pip/poses.js';
import { cut } from './pip/smooth.js';

/** A figure unit in tiles. */
const SCALE = UNIT / SIZE;
const WAYS = [0.25, 0, 0.75, 0.5];
/** Turned to the child, who looks from between +x and +z. */
const FRONT = 0.125;
/** In the car his head is as large as that of the figure of all Pip games in a tile of 0.7. */
const CAR = 0.7 / 0.85 / SIZE;
const WAVES = 5;

/**
 * His pictures are drawn so far ahead of where the day has him, in tiles. His rump reaches further back than his chest
 * reaches forward at the height of the others (his nose is over their heads): so he takes as much room before as behind.
 */
const FORWARD = 0.18;

/**
 * Under a coaster he walks low, with half way as a step between, shown only for a moment on the way down and up. So
 * many pictures in a round of each, and how far ahead they are drawn: drawn in, he takes less room ahead.
 */
export const DUCK = Object.freeze({
  half: { deep: 0.3, steps: 6, far: 0.14 },
  low: { deep: 0.6, steps: 12, far: 0.11 },
});

/** Moves a figure that far ahead, for the way that it looks. */
function forward(object, yaw, far) {
  object.position.x += Math.sin(yaw) * far;
  object.position.z += Math.cos(yaw) * far;
}

const FACE = {
  pitch: 0, yaw: 0, roll: 0, twist: 0, breathe: 0, gazeX: 0, gazeY: 0, lids: 0, mouth: 0, scarfX: 0, scarfZ: 0,
  earLx: 0, earLy: 0, earLz: 0, earRx: 0, earRy: 0, earRz: 0,
};

/** Each half of the pole of his flag, in tiles. It slides into itself, so that the flag can go under a rail. */
export const POLE = 0.95;
const CLOTH_COLOUR = '#19b8d0';
const POLE_COLOUR = '#fff8ea';
/** Of the flag that stands there far out: its top, and how much larger its cloth is. */
const FAR_TOP = 3.6;
const FAR_CLOTH = 1.9;

/** The pennant in the colour of his scarf, which nothing else on the land has: streaming to +z from the pole. */
function pennant(large) {
  const cloth = mesh([cone(0.28 * large, 0.72 * large, CLOTH_COLOUR, [0, 0, 0], 4)]);
  cloth.rotation.x = Math.PI / 2;
  cloth.scale.set(0.16, 1, 1);
  cloth.position.z = 0.37 * large;
  return cloth;
}

/** A piece of the pole `long` tiles, upright from the floor, `large` times as thick as the small one; `knob` on top. */
function pole(long, large = 1, knob = true) {
  const made = [cyl(0.036 * large, 0.036 * large, long, POLE_COLOUR, [0, long / 2, 0], 8)];
  if (knob) made.push(ball([0, long, 0], [0.11 * large, 0.11 * large, 0.11 * large], '#ffd23e'));
  return mesh(made);
}

/** The large flag that stands there far out: its pennant turned `yaw`, broad side to the child. */
function farFlag(yaw) {
  const cloth = group(pennant(FAR_CLOTH));
  cloth.position.y = FAR_TOP - 0.3 * FAR_CLOTH;
  cloth.rotation.y = yaw;
  return group(pole(FAR_TOP, FAR_CLOTH), cloth);
}

/** The paper that he takes to the bin, in his mouth. */
function paper() {
  const made = mesh([ball([0, 0, 0], [0.11, 0.095, 0.095], '#ffffff')]);
  made.position.set(0, -0.15, 0.41);
  return made;
}

/**
 * One moment of him, turned to `turn`.
 * @param {import('./pip/poses.js').Sheet} sheet
 * @param {{ face?: Partial<typeof FACE>, carries?: boolean, far?: number, paint?: 'picture'|'far' }} [more]
 */
function posed(sheet, turn, { face = {}, carries = false, far = FORWARD, paint = undefined } = {}) {
  const fox = createFigure();
  fox.apply(sheet, { ...FACE, ...face }, paint);
  if (carries) fox.bones.head.add(paper());
  fox.bones.head.add(head(0, 0.26, 0));
  fox.group.scale.setScalar(SCALE * sheet.size);
  fox.group.rotation.y = turn * Math.PI * 2;
  forward(fox.group, fox.group.rotation.y, far);
  return group(fox.group);
}

/**
 * Which bone moves which part of Pip in the car. His tail lies under him there, curled against his flank: it is of his body.
 * His eyes, which the bones `lids` and `gaze` move, stay open: the lids of the car (7) are shapes of their own.
 */
const PARTS = {
  head: 1, gaze: 1, lids: 1, earL: 2, earR: 3, upperL: 4, foreL: 4, handL: 4, pawL: 4, upperR: 5, foreR: 5, handR: 5, pawR: 5, mouth: 6,
};

/**
 * Where the white of his face runs softly into the fur, one colour for each triangle made pale squares, seen from as close
 * as in the car: here a point of his head is white or it is fur. What is painted on him (`feature`) stays as it is.
 */
function tidy(boneOf, color, feature) {
  const cream = new THREE.Color('#fff6de');
  for (let i = 0; i < color.count; i++) {
    // How much white is in an orange: its blue, between that of fur and that of white.
    const white = (color.getZ(i) - 0.025) / (cream.b - 0.025);
    if (boneOf(i) !== 'head' || feature.getX(i) || color.getX(i) < 0.5 || white <= 0.03 || white >= 0.98) continue;
    const fur = (v, w) => (v - white * w) / (1 - white);
    if (white >= 0.25) color.setXYZ(i, cream.r, cream.g, cream.b);
    else color.setXYZ(i, fur(color.getX(i), cream.r), fur(color.getY(i), cream.g), fur(color.getZ(i), cream.b));
  }
}

/** So far under the fur of his legs the shoulders lie that are on his body, in tiles. */
const UNDER = 0.012;
/**
 * The neck that stays on his body narrows upwards to this share of his own, so that it does not come through his cheek,
 * and the dome that closes his scarf has so many sides.
 */
const NARROW = 0.62;
const DOME = 12;

/** Whether a point is of his scarf, and the height of its middle: under it the cut between neck and body does not show. */
function scarfOf(places, color) {
  const blue = new THREE.Color('#19b8d0');
  const scarf = (i) => Math.abs(color.getX(i) - blue.r) + Math.abs(color.getY(i) - blue.g) + Math.abs(color.getZ(i) - blue.b) < 0.05;
  let top = 0;
  for (let i = 0; i < color.count; i++) if (scarf(i)) top = Math.max(top, places[i * 3 + 1]);
  return { scarf, high: top - 0.02 };
}

/**
 * The middle of the ring of his scarf, and how wide it is. His head turns with the fur of his neck, which would leave
 * the ring empty for the child to look down into: a narrower neck stays on his body, closed with a low dome of fur.
 */
function collarOf(places, color, boneOf, scarf, axis) {
  const ring = Array.from({ length: color.count }, (_, i) => i).filter((i) => scarf(i) && boneOf(i) === 'neck')
    .map((i) => new THREE.Vector3().fromArray(places, i * 3));
  const middle = ring.reduce((sum, p) => sum.add(p), new THREE.Vector3()).divideScalar(ring.length);
  const radius = ring.reduce((sum, p) => sum + p.clone().sub(middle).projectOnPlane(axis).length(), 0) / ring.length;
  return {
    /** A point of his neck, drawn in towards its middle line, the more the higher it is. */
    narrow(point) {
      const off = new THREE.Vector3().fromArray(point).sub(middle);
      const share = (NARROW - 1) * Math.max(0, Math.min(1, off.dot(axis) / radius + 0.3));
      return off.addScaledVector(off.clone().projectOnPlane(axis), share).add(middle).toArray();
    },
    dome() {
      const right = new THREE.Vector3().crossVectors(axis, new THREE.Vector3(0, 0, 1)).normalize();
      const front = new THREE.Vector3().crossVectors(right, axis);
      const [fur, bib] = ['#f07f2c', '#fff6de'].map((hex) => new THREE.Color(hex));
      const rim = (k) => {
        const a = (k / DOME) * Math.PI * 2;
        return middle.clone().addScaledVector(right, Math.cos(a) * radius).addScaledVector(front, Math.sin(a) * radius);
      };
      const top = middle.clone().addScaledVector(axis, radius * 0.3);
      return Array.from({ length: DOME }, (_, k) => {
        const three = [top, rim(k), rim(k + 1)];
        const normal = new THREE.Triangle(...three).getNormal(new THREE.Vector3());
        if (normal.dot(axis) < 0) {
          three.reverse();
          normal.negate();
        }
        const colour = Math.sin(((k + 0.5) / DOME) * Math.PI * 2) > 0.5 ? bib : fur;
        return three.map((v) => ({ position: v.toArray(), normal: normal.toArray(), colour: colour.toArray() }));
      }).flat();
    },
  };
}

/** The ball of his head, as the engine makes it (`fox/head.js`), in the numbers of his head. */
const BALL = { c: [0, 0.6, 0.03], r: [0.175, 0.148, 0.155] };

/**
 * The lids of the car's Pip, shut: over each eye a patch of fur with the stroke that the engine paints for a shut eye. In
 * the space of his shape, on his head.
 */
function lids() {
  const home = new THREE.Vector3().fromArray(restJoints().head).multiplyScalar(SIZE);
  const centre = new THREE.Vector3().fromArray(HEAD_CENTRE);
  const parts = [-1, 1].flatMap((side) => {
    const x = 0.07 * side;
    const z = surfaceZ(BALL, x, 0.628, 0);
    const rot = [0, side * 0.34, 0];
    return [
      blob({ c: [x, 0.63, z - 0.004], r: [0.058, 0.066, 0.034], seg: [14, 10], rot }, FUR),
      blob({ c: [x, 0.605, z + 0.024], r: [0.035, 0.008, 0.01], seg: [8, 6], rot }, INK),
    ];
  });
  return parts.map((part) => part.translate(-centre.x, -centre.y, -centre.z).scale(HEAD_SCALE * SIZE, HEAD_SCALE * SIZE, HEAD_SCALE * SIZE)
    .translate(home.x, home.y, home.z));
}

/** Pip beside the child in the car: sitting, in eight stiff parts that the ride moves. His lids (7) show only when he blinks. */
function friend() {
  const fox = createFigure();
  // His mouth stands open, as the ride only shows it when he calls out; the paint is of the shut one.
  fox.apply(sitting(), { ...FACE, mouth: 1 });
  const { mouth } = fox.bones;
  const [open, forth] = [mouth.scale.clone(), mouth.position.clone()];
  fox.apply(sitting(), FACE, 'car');
  mouth.scale.copy(open);
  mouth.position.copy(forth);
  fox.group.updateMatrixWorld(true);
  const { geometry } = fox.skin;
  const count = geometry.attributes.position.count;
  const places = new Float32Array(count * 3);
  const spot = new THREE.Vector3();
  for (let i = 0; i < count; i++) fox.skin.getVertexPosition(i, spot).multiplyScalar(CAR).toArray(places, i * 3);
  const { skinIndex, skinWeight } = geometry.attributes;
  const color = geometry.attributes.color.clone();
  const { bones } = fox.skin.skeleton;
  const boneOf = (i) => {
    let most = 0;
    for (let j = 1; j < 4; j++) if (skinWeight.getComponent(i, j) > skinWeight.getComponent(i, most)) most = j;
    return bones[skinIndex.getComponent(i, most)].name;
  };
  tidy(boneOf, color, geometry.attributes.feature);
  const fur = new THREE.Color('#f07f2c');
  for (let i = 0; i < count; i++) {
    const bone = boneOf(i);
    // His tail lies drawn in against him: as far out as in the park it came through the back of the car.
    if (bone.startsWith('tail')) places[i * 3 + 2] = Math.max(places[i * 3 + 2], -0.17);
    // White of his chest that comes through his flank, behind his middle: a speck with a line round it.
    else if (bone !== 'head' && places[i * 3 + 2] < -0.02 && places[i * 3 + 1] > 0.1 && color.getX(i) > 0.5 && color.getZ(i) > 0.1) {
      color.setXYZ(i, fur.r, fur.g, fur.b);
    }
  }
  const bent = new THREE.BufferGeometry();
  bent.setAttribute('position', new THREE.BufferAttribute(places, 3));
  bent.setIndex(geometry.index);
  bent.computeVertexNormals();
  const corners = Array.from({ length: 8 }, () => []);
  const under = [];
  const neck = [];
  const { scarf, high } = scarfOf(places, color);
  for (let i = 0; i < geometry.index.count; i += 3) {
    const three = [0, 1, 2].map((k) => geometry.index.getX(i + k));
    const names = three.map(boneOf);
    const part = Math.max(...names.map((name) => PARTS[name] ?? 0));
    // What of his neck is inside his head turns with it: else it comes through his cheek when he looks far round.
    const turns = part === 0 && three.every((j) => places[j * 3 + 1] > high && !scarf(j));
    corners[turns ? 1 : part].push(...three);
    if (turns) neck.push(...three);
    // His shoulders are on his body too, just under those of his legs: where a leg turns away, one sees fur there.
    if ((part === 4 || part === 5) && !names.every((name) => /^(fore|hand|paw)/.test(name))) under.push(...three);
  }
  const at = (name) => new THREE.Vector3().setFromMatrixPosition(bones.find((bone) => bone.name === name).matrixWorld);
  const collar = collarOf(places, color, boneOf, scarf, at('head').sub(at('neck')).normalize());
  const turned = fox.skin.skeleton.bones.findIndex((bone) => bone.name === 'head');
  const onHead = new THREE.Matrix4().multiplyMatrices(bones[turned].matrixWorld, fox.skin.skeleton.boneInverses[turned]);
  const shut = lids().flatMap((part) => {
    const flat = part.toNonIndexed().applyMatrix4(onHead).scale(CAR, CAR, CAR);
    return Array.from({ length: flat.attributes.position.count }, (_, i) => ({
      position: [0, 1, 2].map((k) => flat.attributes.position.getComponent(i, k)),
      normal: [0, 1, 2].map((k) => flat.attributes.normal.getComponent(i, k)),
      colour: [0, 1, 2].map((k) => flat.attributes.color.getComponent(i, k)),
    }));
  });
  return group(
    ...corners.map((keep, part) => {
      const piece = new THREE.BufferGeometry();
      const of = (from, i) => [from.getX(i), from.getY(i), from.getZ(i)];
      const corner = (i, deep = 0) => {
        const normal = of(bent.attributes.normal, i);
        return { position: of(bent.attributes.position, i).map((v, k) => v - normal[k] * deep), normal, colour: of(color, i) };
      };
      // He is seen from close by: the borders of his fur are cut straight.
      const made3 = [];
      for (let i = 0; i < keep.length; i += 3) made3.push(...cut(keep.slice(i, i + 3).map((j) => corner(j))).flat());
      if (part === 0) {
        for (let i = 0; i < under.length; i += 3) made3.push(...cut(under.slice(i, i + 3).map((j) => corner(j, UNDER))).flat());
        // Where the neck meets the rest of him it is not drawn in: there a crack would show.
        const seam = new Set(keep);
        const drawn = (j) => (seam.has(j) ? corner(j) : { ...corner(j), position: collar.narrow(corner(j).position) });
        for (let i = 0; i < neck.length; i += 3) made3.push(...cut(neck.slice(i, i + 3).map(drawn)).flat());
        made3.push(...collar.dome());
      }
      if (part === 7) made3.push(...shut);
      for (const [name, field] of [['position', 'position'], ['normal', 'normal'], ['color', 'colour']]) {
        piece.setAttribute(name, new THREE.BufferAttribute(Float32Array.from(made3.flatMap((one) => one[field])), 3));
      }
      const made = new THREE.Mesh(piece, new THREE.MeshBasicMaterial({ vertexColors: true }));
      made.userData.part = part;
      return made;
    }),
  );
}

const frames = {};
WAYS.forEach((turn, d) => {
  frames[`sit.${d}`] = () => posed(sitting(), turn);
  // With his back to the child his eyes are not seen.
  if (d < 2) frames[`blink.${d}`] = () => posed(sitting(), turn, { face: { lids: 1 } });
  frames[`point.${d}`] = () => posed(pointing(), turn);
  for (let f = 0; f < STEPS; f++) frames[`walk.${d}.${f}`] = () => posed(walking(f / STEPS), turn);
  for (let n = 0; n < 5; n++) frames[`bin.${d}.${n}`] = () => posed(binning(n), turn, { carries: n < 3 });
});
// He greets who comes in, and looks at the child while he does: his body a little aside, his ears out. The paw goes out
// and back through these.
for (let n = 0; n < WAVES; n++) {
  const up = n / (WAVES - 1);
  // His ears go out to the sides, further as the paw comes up.
  const face = { earLz: -0.2 - 0.3 * up, earRz: 0.2 + 0.3 * up };
  frames[`wave.${n}`] = () => posed(waving(up * 2 - 1), FRONT + TURNED / (Math.PI * 2), { face });
}
// Far out he is too small to find: there one large flag stands where he is. His own flag is drawn live, from its shapes.
frames['flag.far'] = () => farFlag((3 * Math.PI) / 4);

/** His low walks are a set of their own: only a park with a coaster needs them. */
const low = {};
WAYS.forEach((turn, d) => {
  for (const [name, { deep, steps, far }] of Object.entries(DUCK)) {
    for (let f = 0; f < steps; f++) low[`${name}.${d}.${f}`] = () => posed(crouching(f / steps, deep), turn, { far });
  }
});

export default [{
  name: 'pip',
  // He sits beside the child, who sees him from close by: keep his eyes, muzzle and ears round.
  ride: { big: 3, keep: 9000 },
  set: 'pip',
  outline: false,
  frames,
  // For the ride: Pip in the park, and Pip in the car beside the child.
  shapes: {
    idle: () => posed(sitting(), 0, { far: 0, paint: 'far' }),
    friend,
    'pole-low': () => group(pole(POLE, 1, false)),
    'pole-high': () => group(pole(POLE)),
    cloth: () => group(pennant(1)),
  },
}, {
  name: 'pip-low',
  set: 'pip-low',
  outline: false,
  frames: low,
}];
