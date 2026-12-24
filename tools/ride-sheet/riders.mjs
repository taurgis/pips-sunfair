/**
 * @file Stand-in riders for the page of a ride and for its measuring: visitors as large as the game's, who sit
 * astride, side by side, or walk, by the numbers of src/shared/seats.js. The animals of the game take their place
 * in the park (packages V1 and V2); they keep to the same numbers.
 */
import { INK, both, group, mesh, nub, rod } from '../../art/kit/index.js';
import { STRADDLE } from '../../src/shared/seats.js';

const SEATED = 0.95;
const WALKING = 0.82;
const KINDS = [
  { coat: '#ffd9e4', face: '#ffe6ee', ear: [[0.08, 0.7, -0.03], [0.045, 0.16, 0.035]], hat: '#2f7de0' },
  { coat: '#d9a373', face: '#f0c1a2', ear: [[0.11, 0.62, -0.01], [0.065, 0.07, 0.03]], hat: '#ffc928' },
  { coat: '#aab6bd', face: '#d3dadd', ear: [[0.13, 0.61, -0.02], [0.08, 0.085, 0.025]], hat: '#ff5a4a' },
  { coat: '#8f5a34', face: '#e5aa89', ear: [[0.1, 0.6, -0.01], [0.04, 0.045, 0.03]], hat: '#8bd3a0' },
];

const pair = (make) => mesh(both(make));

/** Trunk, head and face: the same in every posture, looking to +z. */
function body({ coat, face, ear: [[ex, ey, ez], size], hat }) {
  return mesh([
    nub([0, 0.23, 0], [0.15, 0.19, 0.135], coat),
    nub([0, 0.21, 0.05], [0.1, 0.13, 0.095], face),
    nub([0, 0.47, 0.02], [0.165, 0.15, 0.145], coat),
    nub([0, 0.43, 0.11], [0.085, 0.065, 0.065], face),
    nub([0, 0.455, 0.172], [0.022, 0.018, 0.016], '#ff7a9d'),
    ...both((s) => [nub([ex * s, ey, ez], size, coat), nub([0.072 * s, 0.505, 0.146], [0.028, 0.034, 0.018], INK)]),
    nub([0, 0.615, 0.0], [0.11, 0.038, 0.11], hat),
  ]);
}

const limb = (from, to, colour, r = 0.038) => rod([from, [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2], to], r, colour, 6);

/** Limbs for a posture. `step`: 0 to 1 of a step while walking. Built at the size of the model, before it is scaled. */
function limbs({ coat }, posture, step) {
  if (posture === 'astride') {
    const { foot, paw } = STRADDLE;
    const at = ({ aside, up, ahead }, s) => [(aside * s) / SEATED, up / SEATED, ahead / SEATED];
    return mesh(both((s) => [
      limb([0.09 * s, 0.09, 0], [0.142 * s, 0.03, 0.04], coat, 0.042),
      limb([0.142 * s, 0.03, 0.04], at(foot, s), coat, 0.036),
      nub(at(foot, s), [0.035, 0.03, 0.055], coat),
      limb([0.12 * s, 0.31, 0.03], [at(paw, s)[0] * 1.3, at(paw, s)[1], 0.14], coat, 0.03),
      limb([at(paw, s)[0] * 1.3, at(paw, s)[1], 0.14], at(paw, s), coat, 0.024),
      nub(at(paw, s), [0.028, 0.032, 0.028], coat),
    ]));
  }
  if (posture === 'sit') {
    return mesh(both((s) => [
      limb([0.08 * s, 0.07, 0.04], [0.08 * s, 0.07, 0.17], coat, 0.045),
      nub([0.08 * s, 0.06, 0.19], [0.048, 0.045, 0.07], coat),
      limb([0.12 * s, 0.3, 0.03], [0.07 * s, 0.17, 0.15], coat, 0.03),
      nub([0.07 * s, 0.17, 0.16], [0.032, 0.032, 0.032], coat),
    ]));
  }
  const swing = Math.sin(step * Math.PI * 2);
  return pair((s) => [
    nub([0.085 * s, 0.045 + Math.max(0, s * swing) * 0.06, 0.03 + swing * s * 0.12], [0.06, 0.05, 0.095], coat),
    limb([0.13 * s, 0.3, 0], [0.17 * s, 0.17, -swing * s * 0.09], coat, 0.032),
  ]);
}

/**
 * @param {number} who which of the four
 * @param {'astride'|'sit'|'walk'} posture
 * @returns a figure whose floor is where it sits or stands, looking to +z
 */
export function rider(who, posture, step = 0) {
  const kind = KINDS[who % KINDS.length];
  const trunk = body(kind);
  if (posture === 'walk') trunk.position.y = 0.05 + Math.abs(Math.cos(step * Math.PI * 2)) * 0.035;
  const figure = group(trunk, limbs(kind, posture, step));
  figure.scale.setScalar(posture === 'walk' ? WALKING : SEATED);
  return figure;
}
