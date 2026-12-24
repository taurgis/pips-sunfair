/** @file The octopus ride (a later area). Taken from the first pixel park, as it is (docs/reference/park/bake/). */
import * as THREE from 'three';
import { group, turns } from '../../kit/index.js';
import { octopus } from '../giants/octopus-body.js';
import { sitter, deck } from './parts.js';

const TAU = Math.PI * 2;

function build(full) {
  const m = octopus();
  m.g.scale.setScalar(1.18);
  const kids = full ? [0, 1, 2, 3, 4, 5].map((i) => sitter(i % 3)) : null;
  const g = group(deck(4, 4, '#6fd0f0', '#ffe9b8'), m.g, ...(kids ?? []));
  const arms = m.g.children[1].children;
  const legs = (p) => {
    m.g.children[1].rotation.y = (p * TAU) / 3;
    arms.forEach((a, i) => {
      a.rotation.x = full ? -Math.sin((p + (i % 2) * 0.5) * TAU) * 0.2 - 0.12 : 0.05;
    });
  };
  return {
    g,
    at(p) {
      legs(p);
      g.updateMatrixWorld(true);
      kids?.forEach((v, i) => {
        const q = new THREE.Vector3(0, 0.55, 1.25).applyMatrix4(arms[i].matrixWorld);
        g.worldToLocal(q);
        v.position.copy(q);
        v.rotation.y = (p * TAU) / 3 + (i * TAU) / 6;
      });
    },
  };
}

/** One picture of the running ride, p from 0 to 1. */
function running(p) {
  ride ??= build(true);
  ride.at(p);
  return ride.g;
}
let ride;

function still() {
  const empty = build(false);
  empty.at(0);
  return empty.g;
}

export default {
  name: 'octopus-ride',
  ride: { big: 6 },
  set: 'beach',
  sketch: true,
  casts: true,
  frames: { e: still, ...turns(12, running) },
};
