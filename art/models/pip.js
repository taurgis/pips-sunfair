/**
 * @file Pip in his park: the fox on four legs of Pip's Burrow, in every posture that he has here, and his shapes for the
 * ride. The names of the frames are read by src/render/pip/frames.js. A way `d` is +x, +z, -x, -z.
 */
import * as THREE from 'three';
import { ball, cone, cyl, group, head, mesh } from '../kit/index.js';
import { createFigure } from './pip/fox/figure.js';
import { SIZE } from './pip/fox/shape.js';
import {
  binning, pointing, sitting, standing, STEPS, UNIT, walking, waving,
} from './pip/poses.js';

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

/** Moves a figure that far ahead, for the way that it looks. */
function forward(object, yaw, far) {
  object.position.x += Math.sin(yaw) * far;
  object.position.z += Math.cos(yaw) * far;
}

const FACE = {
  pitch: 0, yaw: 0, roll: 0, twist: 0, breathe: 0, earLx: 0, earLz: 0, earRx: 0, earRz: 0, gazeX: 0, gazeY: 0, lids: 0, mouth: 0, scarfX: 0, scarfZ: 0,
};

/** The top of his flag above the ground, in tiles: over his own ears and over everybody else. */
const FLAG_TOP = 2.2;
/** Of the flag that stands there far out: its top, and how much larger its cloth is. */
const FAR_TOP = 3.6;
const FAR_CLOTH = 1.9;

/**
 * The flag by which he is found from far: a pole `long` tiles, its pennant turned `yaw` to him and `large` times the
 * small one, in the colour of his scarf, which nothing else on the land has.
 */
function flag(long, yaw, large = 1) {
  const pennant = mesh([cone(0.28 * large, 0.72 * large, '#19b8d0', [0, 0, 0], 4)]);
  pennant.rotation.x = -Math.PI / 2;
  pennant.scale.set(0.16, 1, 1);
  pennant.position.z = -0.37 * large;
  const cloth = group(pennant);
  cloth.position.y = long - 0.3 * large;
  cloth.rotation.y = yaw;
  const [thick, knob] = [0.036 * large, 0.11 * large];
  return group(mesh([cyl(thick, thick, long, '#fff8ea', [0, long / 2, 0], 8), ball([0, long, 0], [knob, knob, knob], '#ffd23e')]), cloth);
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
 * @param {{ face?: Partial<typeof FACE>, carries?: boolean }} [more]
 */
function posed(sheet, turn, { face = {}, carries = false, far = FORWARD } = {}) {
  const fox = createFigure();
  fox.apply(sheet, { ...FACE, ...face });
  if (carries) fox.bones.head.add(paper());
  fox.bones.head.add(head(0, 0.26, 0));
  fox.group.scale.setScalar(SCALE * sheet.size);
  fox.group.rotation.y = turn * Math.PI * 2;
  forward(fox.group, fox.group.rotation.y, far);
  return group(fox.group);
}

/**
 * His flag alone, upright from where his back is in this sheet. A picture of its own, drawn at the same spot as his:
 * each pixel knows how far to the front it is, so head and ears stay before the pole, and every posture is smaller.
 */
function flagOn(sheet, turn) {
  const fox = createFigure();
  fox.apply(sheet, FACE);
  fox.group.scale.setScalar(SCALE * sheet.size);
  const yaw = turn * Math.PI * 2;
  fox.group.rotation.y = yaw;
  forward(fox.group, yaw, FORWARD);
  fox.group.updateMatrixWorld(true);
  const back = fox.bones.mid.getWorldPosition(new THREE.Vector3());
  // The pennant shows its broad side to the child and streams to the side that he is not walking to.
  const broad = Math.sin(yaw) > Math.cos(yaw) + 1e-6 ? (3 * Math.PI) / 4 : -Math.PI / 4;
  const made = flag(FLAG_TOP - back.y, broad - yaw);
  made.position.copy(back);
  made.rotation.order = 'YXZ';
  made.rotation.set(-0.12, yaw, 0);
  return group(made);
}

/** Which bone moves which part of Pip in the car. His tail lies under him there, so it is left out. */
const PARTS = {
  head: 1, gaze: 1, earL: 2, earR: 3, upperL: 4, foreL: 4, handL: 4, pawL: 4, upperR: 5, foreR: 5, handR: 5, pawR: 5, mouth: 6, lids: 7,
};

/** Pip beside the child in the car: sitting, in eight stiff parts that the ride moves. His lids (7) show only when he blinks. */
function friend() {
  const fox = createFigure();
  fox.apply(sitting(), { ...FACE, lids: 1, mouth: 1 });
  fox.group.updateMatrixWorld(true);
  const { geometry } = fox.skin;
  const count = geometry.attributes.position.count;
  const places = new Float32Array(count * 3);
  const spot = new THREE.Vector3();
  for (let i = 0; i < count; i++) fox.skin.getVertexPosition(i, spot).multiplyScalar(CAR).toArray(places, i * 3);
  const bent = new THREE.BufferGeometry();
  bent.setAttribute('position', new THREE.BufferAttribute(places, 3));
  bent.setIndex(geometry.index);
  bent.computeVertexNormals();
  const { skinIndex, skinWeight, color } = geometry.attributes;
  const { bones } = fox.skin.skeleton;
  const boneOf = (i) => {
    let most = 0;
    for (let j = 1; j < 4; j++) if (skinWeight.getComponent(i, j) > skinWeight.getComponent(i, most)) most = j;
    return bones[skinIndex.getComponent(i, most)].name;
  };
  const corners = Array.from({ length: 8 }, () => []);
  for (let i = 0; i < geometry.index.count; i += 3) {
    const three = [0, 1, 2].map((k) => geometry.index.getX(i + k));
    const names = three.map(boneOf);
    if (!names.some((name) => name.startsWith('tail'))) corners[Math.max(...names.map((name) => PARTS[name] ?? 0))].push(...three);
  }
  return group(
    ...corners.map((keep, part) => {
      const piece = new THREE.BufferGeometry();
      for (const [name, from] of [['position', bent.attributes.position], ['normal', bent.attributes.normal], ['color', color]]) {
        const values = new Float32Array(keep.length * 3);
        keep.forEach((i, at) => {
          for (let k = 0; k < 3; k++) values[at * 3 + k] = from.getComponent(i, k);
        });
        piece.setAttribute(name, new THREE.BufferAttribute(values, 3));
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
  for (const [on, sheet] of [['up', standing], ['sit', sitting], ['rear', () => binning(0)]]) {
    frames[`flag.${on}.${d}`] = () => flagOn(sheet(), turn);
  }
});
// He waves to who comes in, and looks at the child while he does. The paw goes out and back through these.
for (let n = 0; n < WAVES; n++) frames[`wave.${n}`] = () => posed(waving((n / (WAVES - 1)) * 2 - 1), FRONT);
frames['flag.wave'] = () => flagOn(sitting(), FRONT);
// Far out he is too small to find: there one large flag stands where he is, broad side to the child.
frames['flag.far'] = () => {
  const made = flag(FAR_TOP, -Math.PI / 4, FAR_CLOTH);
  return group(made);
};

export default {
  name: 'pip',
  // He sits beside the child, who sees him from close by: keep his eyes, muzzle and ears round.
  ride: { big: 3, keep: 4000 },
  set: 'pip',
  outline: false,
  frames,
  // For the ride: Pip in the park, and Pip in the car beside the child.
  shapes: { idle: () => posed(sitting(), 0, { far: 0 }), friend },
};
