/**
 * @file The other animals of the hours (docs/rides/sun-clock.md): the squirrel with its great tail and tufted ears, the
 * long low lizard, the tortoise in her domed shell, the rabbit with long ears, the hedgehog in his coat of spines and the
 * bat with its webbed wings. Each part round its own joint: +z to the front, +x to the animal's left.
 */
import * as THREE from 'three';
import { INK, paintFlat } from '../../../kit/index.js';
import { blade, pea, stick, taper } from './low.js';
import { live } from './model.js';

const eyes = (y, z, x, r = 0.016) => [-1, 1].map((s) => pea([x * s, y, z], [r, r * 1.15, r * 0.8], INK, 0));
/** A spine: a small point from [x, y, z] outwards. */
const spine = ([x, y, z], long, colour) => {
  const g = new THREE.ConeGeometry(0.022, long, 4, 1, true).translate(0, long / 2, 0);
  const out = new THREE.Vector3(x, y * 1.2, z - 0.02).normalize();
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), out));
  return paintFlat(g.translate(x, y, z), colour);
};

/* ---------------------------------------------------------------- the squirrel */

const FOX = '#d96f2e';
const squirrel = {
  body: () => [pea([0, 0.02, -0.03], [0.09, 0.095, 0.12], FOX), pea([0, 0.0, 0.06], [0.07, 0.075, 0.07], FOX),
    pea([0, -0.03, 0.04], [0.05, 0.06, 0.08], '#fff0d8', 0)],
  head: () => [
    pea([0, 0, 0.01], [0.07, 0.068, 0.072], FOX),
    pea([0, -0.022, 0.065], [0.036, 0.03, 0.035], '#fff0d8', 0),
    pea([0, -0.01, 0.1], [0.014, 0.012, 0.01], INK, 0),
    ...eyes(0.012, 0.062, 0.044),
    // pointed ears with a tuft
    ...[-1, 1].flatMap((s) => [blade([[s * 0.02, 0.05, 0], [s * 0.07, 0.035, 0], [s * 0.058, 0.13, -0.008]], FOX),
      blade([[s * 0.048, 0.12, -0.008], [s * 0.068, 0.12, -0.008], [s * 0.068, 0.175, -0.015]], '#a8501e')]),
  ],
  // the tail stands up behind it in a great curl, thick as its body
  tail: () => [[0.02, -0.05, 0.05], [0.09, -0.11, 0.07], [0.19, -0.12, 0.082], [0.28, -0.085, 0.078], [0.33, -0.015, 0.058]]
    .map(([y, z, r], i) => pea([0, y, z], [r * 0.85, r, r], i % 2 ? '#e8893e' : FOX, i === 0 || i === 4 ? 0 : 1)),
  hind: () => [pea([0, -0.02, 0], [0.04, 0.065, 0.06], FOX, 0), stick([[0, -0.08, -0.02], [0, -0.108, 0.07]], 0.02, '#a8501e', 1)],
  fore: () => [stick([[0, 0, -0.01], [0, -0.13, 0.03]], 0.019, FOX, 1), pea([0, -0.13, 0.04], [0.022, 0.014, 0.028], '#a8501e', 0)],
};

/* ---------------------------------------------------------------- the lizard */

const MOSS = '#6cb54a';
// the elbow stands out, the foot spreads its toes
const lizardLeg = (s) => [
  stick([[0, 0, 0], [s * 0.075, 0.012, -0.012]], 0.018, MOSS, 1),
  stick([[s * 0.075, 0.012, -0.012], [s * 0.085, -0.065, 0.01]], 0.015, MOSS, 1),
  blade([[s * 0.075, -0.066, 0.01], [s * 0.12, -0.072, -0.022], [s * 0.1, -0.072, 0.008], [s * 0.125, -0.072, 0.012],
    [s * 0.1, -0.072, 0.02], [s * 0.115, -0.072, 0.045]], '#4d8a36'),
];
const lizard = {
  chest: () => [pea([0, 0, 0], [0.066, 0.046, 0.1], MOSS), pea([0, -0.014, 0], [0.056, 0.035, 0.09], '#f2e58a', 0),
    ...[-0.04, 0.03].map((z) => pea([0, 0.046, z], [0.03, 0.01, 0.022], '#356b3a', 0))],
  hips: () => [pea([0, 0, 0], [0.058, 0.043, 0.09], MOSS), pea([0, 0.042, -0.02], [0.028, 0.01, 0.022], '#356b3a', 0)],
  head: () => [pea([0, 0, 0], [0.05, 0.036, 0.058], MOSS), pea([0, -0.008, 0.05], [0.032, 0.022, 0.04], MOSS, 0),
    ...[-1, 1].map((s) => pea([s * 0.04, 0.02, 0.016], [0.018, 0.018, 0.018], '#ffd23e', 0)), ...eyes(0.022, 0.028, 0.047, 0.01)],
  tail: () => [taper([[0, 0, 0.03], [0, -0.008, -0.05], [0, -0.022, -0.13]], 0.038, 0.02, MOSS, 2)],
  tip: () => [taper([[0, 0, 0.01], [0, -0.012, -0.08], [0, -0.018, -0.17]], 0.02, 0.003, '#4d8a36', 2)],
  legL: () => lizardLeg(1),
  legR: () => lizardLeg(-1),
};

/* ---------------------------------------------------------------- the tortoise */

const SHELL = '#8a7a2e';
const SKIN = '#b9c46a';
const tortoise = {
  shell: () => [
    new THREE.SphereGeometry(1, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(0.17, 0.17, 0.2),
    ...[[0, 0.162, 0], [0, 0.132, 0.11], [0, 0.132, -0.11], [0.105, 0.11, 0.055], [-0.105, 0.11, 0.055], [0.105, 0.11, -0.06], [-0.105, 0.11, -0.06]]
      .map((p) => pea(p, [0.045, 0.018, 0.045], '#c9a93e', 0)),
    paintFlat(new THREE.CylinderGeometry(1, 1, 0.035, 12).scale(0.185, 1, 0.215), '#e2c96a'),
  ].map((g, i) => (i ? g : paintFlat(g, SHELL))),
  head: () => [stick([[0, -0.01, -0.07], [0, 0.028, 0.05]], 0.032, SKIN, 1), pea([0, 0.04, 0.07], [0.048, 0.044, 0.056], SKIN),
    ...eyes(0.055, 0.105, 0.028, 0.011)],
  tail: () => [blade([[-0.025, 0, 0.02], [0.025, 0, 0.02], [0, -0.02, -0.06]], SKIN)],
  leg: () => [pea([0, -0.05, 0], [0.04, 0.062, 0.042], SKIN),
    blade([[-0.03, -0.1, 0.02], [0.03, -0.1, 0.02], [0, -0.108, 0.055]], '#fff0d8')],
};

/* ---------------------------------------------------------------- the rabbit */

const GREY = '#d8d2dc';
const rabbit = {
  body: () => [pea([0, 0.01, -0.05], [0.1, 0.1, 0.11], GREY), pea([0, 0.01, 0.06], [0.075, 0.08, 0.085], GREY),
    pea([0, -0.04, 0.05], [0.05, 0.055, 0.07], '#ffffff')],
  head: () => [pea([0, 0, 0.01], [0.072, 0.07, 0.076], GREY), pea([0, -0.022, 0.065], [0.042, 0.032, 0.032], '#ffffff'),
    pea([0, -0.006, 0.096], [0.016, 0.012, 0.01], '#ff7a9d', 0), ...eyes(0.012, 0.064, 0.047)],
  ears: () => [-1, 1].flatMap((s) => [
    blade([[s * 0.012, -0.02, 0], [s * 0.058, 0, 0], [s * 0.078, 0.11, -0.02], [s * 0.062, 0.19, -0.03], [s * 0.028, 0.14, -0.02], [s * 0.01, 0.05, 0]], GREY),
    blade([[s * 0.028, 0.02, 0.006], [s * 0.052, 0.03, 0.006], [s * 0.056, 0.13, -0.012], [s * 0.038, 0.09, -0.004]], '#ff9dbb'),
  ]),
  tail: () => [pea([0, 0.01, -0.02], [0.048, 0.05, 0.045], '#ffffff')],
  hind: () => [pea([0, 0, 0], [0.042, 0.068, 0.072], GREY), stick([[0, -0.06, -0.05], [0, -0.095, 0.02], [0, -0.1, 0.1]], 0.025, GREY, 2)],
  fore: () => [stick([[0, 0, 0], [0, -0.12, 0.012]], 0.022, GREY, 1), pea([0, -0.12, 0.028], [0.025, 0.014, 0.034], '#ffffff', 0)],
};

/* ---------------------------------------------------------------- the hedgehog */

const COAT = '#7a5232';
/** Where the spines of the coat stand: rows over the back, none on the face. */
const SPINES = [[5, 0.0, 0.125], [7, 0.06, 0.1], [8, 0.11, 0.05], [5, 0.13, 0.0]].flatMap(([n, up, out], row) =>
  Array.from({ length: n }, (_, i) => {
    const a = Math.PI * 0.35 + ((i + (row % 2) / 2) / n) * Math.PI * 1.3;
    return [Math.sin(a) * out * 1.05, up - 0.02, Math.cos(a) * out * 1.3];
  }));
const hedgehog = {
  coat: () => [pea([0, 0, -0.01], [0.13, 0.11, 0.155], COAT), ...SPINES.map((p, i) => spine(p, 0.072, i % 3 ? '#5c3a20' : '#c9a06a'))],
  head: () => [pea([0, 0, 0], [0.07, 0.062, 0.07], '#f3dcb4'), taper([[0, -0.005, 0.04], [0, -0.016, 0.09], [0, -0.012, 0.13]], 0.038, 0.014, '#f3dcb4'),
    pea([0, -0.01, 0.135], [0.019, 0.017, 0.015], INK, 0), ...eyes(0.018, 0.058, 0.036, 0.012),
    ...[-1, 1].map((s) => pea([s * 0.052, 0.045, -0.005], [0.024, 0.028, 0.012], '#c9a06a', 0))],
  foot: () => [pea([0, -0.02, 0.012], [0.028, 0.016, 0.042], '#c9a06a')],
};

/* ---------------------------------------------------------------- the bat */

const NIGHT = '#5a4a80';
const WEB = '#3f3360';
const batWing = (s) => [
  blade([[0, 0, 0.035], [s * 0.13, 0.012, 0.045], [s * 0.13, 0, -0.085], [s * 0.085, 0, -0.045], [s * 0.05, 0, -0.085], [0, 0, -0.05]], NIGHT),
  stick([[0, 0, 0.035], [s * 0.13, 0.012, 0.045]], 0.011, WEB, 1),
];
const batTip = (s) => [
  // the hand: long fingers with webbing between, scalloped behind
  blade([[0, 0.012, 0.035], [s * 0.08, 0.02, 0.05], [s * 0.19, 0, -0.035], [s * 0.115, 0, -0.035], [s * 0.1, 0, -0.095], [s * 0.05, 0, -0.06],
    [0, 0, -0.085]], NIGHT),
  stick([[0, 0.012, 0.035], [s * 0.08, 0.022, 0.05], [s * 0.19, 0, -0.035]], 0.009, WEB, 2),
  stick([[s * 0.08, 0.02, 0.048], [s * 0.1, 0, -0.095]], 0.007, WEB, 1),
];
const bat = {
  body: () => [
    pea([0, 0, -0.01], [0.065, 0.07, 0.085], NIGHT),
    pea([0, 0.05, 0.07], [0.062, 0.056, 0.056], NIGHT),
    pea([0, 0.03, 0.115], [0.026, 0.02, 0.02], '#c79bf0', 0),
    ...eyes(0.065, 0.118, 0.03, 0.014),
    ...[-1, 1].flatMap((s) => [blade([[s * 0.012, 0.09, 0.06], [s * 0.065, 0.07, 0.06], [s * 0.075, 0.175, 0.045]], NIGHT),
      stick([[s * 0.025, -0.05, -0.05], [s * 0.035, -0.12, -0.03]], 0.008, WEB, 1)]),
  ],
  wingL: () => batWing(1),
  wingR: () => batWing(-1),
  tipL: () => batTip(1),
  tipR: () => batTip(-1),
};

export default [
  live('squirrel', squirrel), live('lizard', lizard), live('tortoise', tortoise), live('rabbit', rabbit),
  live('hedgehog', hedgehog), live('bat', bat),
];
