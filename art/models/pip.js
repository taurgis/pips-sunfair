/** @file Pip as in the first pixel park: standing around, jumping and pointing. From docs/reference/park/bake/. */
import * as THREE from 'three';
import { group, head } from '../kit/index.js';
import { PIP_DETAIL } from './pip/geo.js';
import { createPip } from './pip/Pip.js';
import { BONES, pipGeometry, SIZE } from './pip/pipModel.js';

/** How tall he is in the park, in tiles. */
const HEIGHT = 1.35;

/** Pip some moments into a pose: each step further is 0.09 s later. */
function posed(pose, step) {
  const pip = createPip({ preset: 'high', sketch: true, chin: -0.1, seed: 7 });
  pip.setPose(pose);
  for (let i = 0; i < 6 + step; i++) pip.update(0.09);
  pip.bones.head.add(head(0, 0.5, 0));
  const body = pip.group;
  body.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(body);
  body.scale.setScalar(HEIGHT / (box.max.y - box.min.y));
  body.rotation.y = 0.5;
  return group(body);
}

/** Which bone moves which part of Pip in the car. His tail lies under him there, so it is left out. */
const PARTS = { head: 1, gaze: 1, earL: 2, earR: 3, armL: 4, foreL: 4, pawL: 4, armR: 5, foreR: 5, pawR: 5, mouth: 6, lids: 7 };

/** Pip beside the child in the car: sitting, in eight stiff parts that the ride moves. His lids (7) show only when he blinks. */
function friend() {
  const g = pipGeometry(PIP_DETAIL.high).toNonIndexed();
  const { skinIndex, skinWeight } = g.attributes;
  const boneOf = (i) => {
    let most = 0;
    for (let j = 1; j < 4; j++) if (skinWeight.getComponent(i, j) > skinWeight.getComponent(i, most)) most = j;
    return BONES[skinIndex.getComponent(i, most)].name;
  };
  const corners = Array.from({ length: 8 }, () => []);
  for (let i = 0; i < g.attributes.position.count; i += 3) {
    const bones = [0, 1, 2].map((k) => boneOf(i + k));
    if (!bones.some((name) => name.startsWith('tail'))) corners[Math.max(...bones.map((name) => PARTS[name] ?? 0))].push(i, i + 1, i + 2);
  }
  return group(
    ...corners.map((keep, part) => {
      const piece = new THREE.BufferGeometry();
      for (const name of ['position', 'normal', 'color']) {
        const from = g.attributes[name];
        const values = new Float32Array(keep.length * 3);
        keep.forEach((i, at) => {
          for (let k = 0; k < 3; k++) values[at * 3 + k] = from.getComponent(i, k) * (name === 'position' ? 0.7 / SIZE : 1);
        });
        piece.setAttribute(name, new THREE.BufferAttribute(values, 3));
      }
      const mesh = new THREE.Mesh(piece, new THREE.MeshBasicMaterial({ vertexColors: true }));
      mesh.userData.part = part;
      return mesh;
    }),
  );
}

const moves = (pose, n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`${pose}${i}`, () => posed(pose, i)]));

export default {
  name: 'pip',
  // He sits beside the child, who sees him from close by: keep his eyes and paws.
  ride: { big: 3, keep: 2600 },
  set: 'common',
  sketch: true,
  outline: false,
  frames: { ...moves('idle', 6), ...moves('jump', 8), ...moves('point', 1) },
  // For the ride: Pip in the park, and Pip in the car beside the child.
  shapes: { idle: () => posed('idle', 0), friend },
};
