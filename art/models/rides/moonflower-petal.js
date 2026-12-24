/**
 * @file One stiff piece of a petal of the Moonflower (docs/rides/moonflower.md), as a shape that is drawn live: `p0` to
 * `p5` for the inner ring, `q0` to `q5` for the outer one, `d0` to `d2` and `e0` to `e2` for the narrow feet at the
 * door; with `h` behind them as they are half open and `o` wide open.
 * Pink outside and warm inside, in bands along the petal, with a dark rim where it lies over the next, so that the
 * folds of the twisted bud show, as those of a real moonflower do. With `v` at the end of its name a piece has the
 * middle band of its outside lit: the vein up which the light climbs in the shut bud. `render/rides/moonflower-petals.js` says which way
 * each point faces, so that the shade follows the bands.
 */
import * as THREE from 'three';
import { glowing, group, mesh, paintFlat } from '../../kit/index.js';
import { BENDS, BENT, PIECES, VEIN, pieceLength, pieceNormal, piecePoint } from '../../../src/render/rides/moonflower-petals.js';

/**
 * The colours of a petal: across it from the edge that lies on top, in soft bands, deep at the edges and pale in the
 * middle. `lit` says up to which piece a band shines: whole bands, so that by day too light and shade run along the
 * petal, and only the middle of the outside is lit at its foot, where the light of the heart is.
 */
export const OUTSIDE = Object.freeze([
  { colour: '#6a3e55', lit: -1 }, { colour: '#ff9dbb', lit: 5 }, { colour: '#ffb9cb', lit: -1 },
  { colour: '#ffd9e4', lit: 0 }, { colour: '#ffb9cb', lit: -1 }, { colour: '#ff9dbb', lit: 5 },
]);
export const INSIDE = Object.freeze([
  { colour: '#c79bf0', lit: -1 }, { colour: '#ffb9cb', lit: 5 }, { colour: '#ffd9e4', lit: -1 },
  { colour: '#fff3c9', lit: 5 }, { colour: '#ffd9e4', lit: -1 }, { colour: '#ffb9cb', lit: 5 },
]);

const ACROSS = [-1, -0.86, -0.55, -0.18, 0.18, 0.55, 1];
/** How far each place across the last piece reaches along it: further in the middle, so that the petal has a point. */
const TIP = [0.94, 0.97, 1.03, 1.09, 1.09, 1.03, 0.94];

/**
 * A face with three corners, each with the way it faces; `front`: 1 looks away from the middle of the flower, -1
 * toward it.
 */
function face(corners, colour, front) {
  const g = new THREE.BufferGeometry();
  const order = front > 0 ? corners : [corners[0], corners[2], corners[1]];
  g.setAttribute('position', new THREE.Float32BufferAttribute(order.flatMap((c) => c.point), 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(order.flatMap((c) => c.normal.map((v) => v * front)), 3));
  return paintFlat(g, colour);
}

/** A point turned by `by` about the joint that lies `up` along the piece. */
function turned([x, y, z], up, by) {
  const [c, s] = [Math.cos(by), Math.sin(by)];
  return [x, up + c * (y - up) - s * z, s * (y - up) + c * z];
}

/** The band in the middle of the outside, and its colour when the light has climbed to it. */
const MIDDLE = 3;
const LIT = '#ffe27a';

function piece(k, ring, narrow, bend, vein) {
  const faces = [];
  const length = pieceLength(k, ring);
  const normal = (i, t) => pieceNormal(k, ring, narrow, t, ACROSS[i], bend);
  /** The corner at column `i`: at the foot of the piece, or at its end. */
  const foot = (i, deep) => {
    const point = piecePoint(k, ring, narrow, 0, ACROSS[i], deep);
    return { point: k ? turned(point, 0, (-BENT[k - 1] / 2) * bend) : point, normal: normal(i, 0) };
  };
  const end = (i, deep) => {
    if (k === PIECES - 1) return { point: piecePoint(k, ring, narrow, TIP[i], ACROSS[i], deep), normal: normal(i, 1) };
    // Shut, a piece reaches a little over the next, so that no light shows at a joint.
    const point = piecePoint(k, ring, narrow, 1 + 0.03 * (1 - bend), ACROSS[i], deep);
    return { point: turned(point, length, (BENT[k] / 2) * bend), normal: normal(i, 1) };
  };
  for (let i = 0; i < ACROSS.length - 1; i++) {
    // Across, a, b are the two sides near the foot of the piece, c, d near its end.
    for (const front of [1, -1]) {
      const deep = front > 0 ? 0 : 0.018;
      const [a, b, c, d] = [foot(i, deep), foot(i + 1, deep), end(i, deep), end(i + 1, deep)];
      const band = (front > 0 ? OUTSIDE : INSIDE)[i];
      const plain = k <= band.lit ? glowing(band.colour) : band.colour;
      const colour = vein && front > 0 && i === MIDDLE ? glowing(LIT) : plain;
      faces.push(face([a, b, d], colour, front), face([a, d, c], colour, front));
    }
  }
  return group(mesh(faces));
}

const shapes = {};
for (let k = 0; k < PIECES; k++) {
  for (const [letter, ring, narrow] of [['p', 0, false], ['q', 1, false], ['d', 0, true], ['e', 1, true]]) {
    if (narrow && k >= PIECES / 2) continue;
    for (const { end, bend } of BENDS) {
      shapes[`${letter}${k}${end}`] = () => piece(k, ring, narrow, bend, false);
      shapes[`${letter}${k}${end}${VEIN}`] = () => piece(k, ring, narrow, bend, true);
    }
  }
}

export default { name: 'moonflower-petal', set: 'garden', outline: false, live: true, frames: {}, shapes, ride: { keep: 100 } };
