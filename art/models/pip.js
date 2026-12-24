/** @file Pip as in the first pixel park: standing around, jumping and pointing. From docs/reference/park/bake/. */
import * as THREE from 'three';
import { group, head } from '../kit/index.js';
import { createPip } from './pip/Pip.js';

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

const moves = (pose, n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`${pose}${i}`, () => posed(pose, i)]));

export default {
  name: 'pip',
  set: 'common',
  sketch: true,
  outline: false,
  frames: { ...moves('idle', 6), ...moves('jump', 8), ...moves('point', 1) },
};
