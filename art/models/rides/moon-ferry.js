/**
 * @file The Moon ferry (docs/rides/moon-ferry.md) beside its boat: the station, which is the coaster's house with
 * gates for four rows and a moon that hangs from its eaves, the moon that sleeps at the top of the track and opens an eye when the
 * boat comes in the evening, the mole with a nightcap who lives in the hill, and a firefly.
 */
import * as THREE from 'three';
import {
  at, both, box, cone, cyl, glowing, group, lamp, mesh, nub, paintFlat, rod, role,
} from '../../kit/index.js';
import { SORTS } from '../../../src/core/coaster/sorts.js';
import { STATION } from '../../../src/core/coaster/shape.js';
import { friend } from './form.js';
import { bar, station } from './station.js';

const { eaves } = STATION;
/** How far a gate reaches over its row: the rows of a ferry stand closer than the cars of a coaster. */
const GATE_LONG = 0.42;
/** The posts of the gates: between the four rows, and at both ends. */
const POSTS = [0.985, 0.505, 0.005, -0.495, -0.975];

const PALE = '#ffe98a';
const SKIN = '#e58b6a';
const BROW = '#6a4a2a';

/**
 * A crescent moon with a face, `r` high from its middle, standing in the plane of x and y, its back to the right.
 * `awake`: one eye is open. @returns {THREE.BufferGeometry[]}
 */
function crescent(r, awake) {
  const shape = new THREE.Shape();
  const n = 32;
  const x = (w, thin) => Math.cos(w) * r * thin - r * 0.45;
  shape.moveTo(x(-Math.PI / 2, 1.05), -r);
  for (let i = 1; i <= n; i++) {
    const w = -Math.PI / 2 + (i / n) * Math.PI;
    shape.lineTo(x(w, 1.05), Math.sin(w) * r);
  }
  for (let i = n - 1; i >= 1; i--) {
    const w = -Math.PI / 2 + (i / n) * Math.PI;
    shape.lineTo(x(w, 0.2), Math.sin(w) * r);
  }
  const thick = r * 0.14;
  const moon = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: true, bevelSize: 0.05 * r, bevelThickness: 0.05 * r, bevelSegments: 2 });
  const front = thick * 0.5 + 0.06 * r + 0.012;
  const on = (px, py) => [px * r, py * r, front];
  const eye = awake
    ? [
      nub(on(0.06, 0.18), [0.085 * r, 0.1 * r, 0.03 * r], '#fffdf2'),
      nub([0.045 * r, 0.17 * r, front + 0.025 * r], [0.045 * r, 0.055 * r, 0.02 * r], '#2b2338'),
      nub([0.03 * r, 0.2 * r, front + 0.042 * r], [0.015 * r, 0.015 * r, 0.008 * r], '#ffffff'),
      rod([on(-0.05, 0.3), on(0.06, 0.34), on(0.17, 0.29)], 0.026 * r, BROW, 10),
    ]
    : [rod([on(-0.06, 0.2), on(0.03, 0.14), on(0.1, 0.13), on(0.2, 0.2)], 0.028 * r, BROW, 10)];
  return [
    paintFlat(moon.translate(0, 0, -thick / 2), glowing(PALE)),
    ...eye,
    nub(on(0.2, -0.26), [0.05 * r, 0.038 * r, 0.035 * r], SKIN),
  ];
}

/**
 * What the front of the station carries besides: a moon that hangs under the eaves, over the heads, and two lanterns
 * at their ends. Nothing stands higher than the flags, so that other rails pass over as over a coaster.
 */
function signs(dir) {
  return group(
    at(group(mesh(crescent(0.2, false))), 0.04 * dir, eaves - 0.3, 0.84),
    mesh([
      rod([[0, eaves, 0.82], [0, eaves - 0.11, 0.83]], 0.008, role('post', 'dark'), 4),
      ...[-1.62, 1.62].flatMap((x) => [
        rod([[x, eaves, 0.8], [x, eaves - 0.16, 0.8]], 0.008, role('post', 'dark'), 4),
        nub([x, eaves - 0.24, 0.8], [0.07, 0.085, 0.07], glowing('#ffd76a')),
        cyl(0.045, 0.045, 0.025, role('car1'), [x, eaves - 0.155, 0.8], 8),
      ]),
    ]),
  );
}

const house = (dir, shape) => {
  const built = station(dir, shape, { posts: POSTS });
  built.add(signs(dir), lamp(0, eaves - 0.3, 0.9, 1.1));
  return built;
};

/** The moon at the top of the track, seen from where the park is seen. */
const moon = (awake) => () => at(group(mesh(crescent(0.72, awake)), lamp(0, 0, 0.3, 2.4)), 0, 0, 0, Math.PI / 4);

/** The mole who lives in the hill: a nightcap over their own cap, and a lantern in the paw that waves. */
function mole(wave) {
  const paw = wave ? [0.19, 0.57, 0.03] : [0.14, 0.15, 0.11];
  const night = mesh([
    cyl(0.09, 0.092, 0.035, '#fff8ea', [0, 0.505, 0], 12),
    cone(0.085, 0.17, '#5d8fd6', [-0.012, 0.6, -0.01], 12),
    nub([-0.075, 0.665, -0.02], [0.028, 0.028, 0.028], '#fff8ea'),
    ...both((s) => nub([0.045 * s, 0.56, 0.062], [0.012, 0.012, 0.008], '#fff3c0')),
    rod([paw, [paw[0] + 0.02, paw[1] - 0.05, paw[2] + 0.01]], 0.007, '#5d3419', 4),
    box(0.075, 0.016, 0.075, 0.004, '#5d3419', [paw[0] + 0.02, paw[1] - 0.055, paw[2] + 0.01]),
    nub([paw[0] + 0.02, paw[1] - 0.105, paw[2] + 0.01], [0.038, 0.05, 0.038], glowing('#ffd76a')),
    box(0.075, 0.014, 0.075, 0.004, '#5d3419', [paw[0] + 0.02, paw[1] - 0.158, paw[2] + 0.01]),
  ]);
  return () => at(group(friend(wave), night, lamp(paw[0], paw[1] - 0.08, 0.15, 0.7)), 0, 0, 0, Math.PI / 4, 1.3);
}

const fly = () => group(mesh([nub([0, 0, 0], [0.032, 0.032, 0.032], glowing('#fff58a'))]), lamp(0, 0, 0, 0.45));

const set = SORTS.ferry.ride;

export default [
  {
    name: set,
    ride: { big: 4 },
    set,
    casts: true,
    frames: { e: () => house(1, false), w: () => house(-1, false) },
    shapes: { e: () => house(1, true), w: () => house(-1, true) },
  },
  { name: 'moon-ferry-gate', set, outline: false, live: true, ride: { keep: 60 }, frames: {}, shapes: { e: () => bar(GATE_LONG) } },
  { name: 'ferry-moon', set, frames: { e: moon(false), o: moon(true) } },
  { name: 'ferry-mole', set, outline: false, frames: { d: mole(0), w: mole(1) } },
  { name: 'ferry-fly', set, outline: false, frames: { e: fly } },
];
