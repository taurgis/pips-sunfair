/**
 * @file A picnic basket on wheels with a striped cloth for a roof (docs/rides/park-train.md). The shapes `c0` to `c2`
 * are the three of a train, each with its own stripes: red, blue and yellow with cream. Its axles are parts of their
 * own (wheels.js). Riders are sunk to the waist: the rim stays under every chin.
 */
import * as THREE from 'three';
import { glowing, group, mesh, paintFlat, role } from '../../kit/index.js';
import { TRAIN } from '../../../src/render/trains/numbers.js';
import { block, cut, faces, live, outward, prism, sheet } from './form.js';

const WEAVE = ['#d9a373', '#c78d5c'];
const INSIDE = '#c08a55';
const RIM = '#8f5a34';
const POST = '#8a5a34';
const CREAM = role('roof2');
const STRIPES = [role('roof1'), role('car1'), role('trim')];
const LAMP = glowing('#ffe08a');
const B = TRAIN.basket;

/** The outline of the basket, `grow` wider all round. */
const outline = (grow) => cut(B.side + grow, B.half + grow, B.cut[0], B.cut[1]);

/**
 * The woven wall: each side of the outline in one wood with every other square of a darker one laid on it, in two
 * rows, and plain inside.
 */
function walls() {
  const [out, lay, inner] = [outline(-0.022), outline(-0.02), outline(-0.034)];
  const [low, high] = [B.floor, B.rim - 0.03];
  const wall = (ring, i, from, to, y0, y1) => {
    const [a, b] = [ring[i], ring[(i + 1) % ring.length]];
    const at = (u, y) => [a[0] + (b[0] - a[0]) * u, y, a[1] + (b[1] - a[1]) * u];
    return [at(from, y0), at(to, y0), at(to, y1), at(from, y1)];
  };
  const base = [];
  const squares = [];
  const inside = [];
  out.forEach((from, i) => {
    const to = out[(i + 1) % out.length];
    const n = Math.max(1, Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / 0.19));
    base.push(wall(out, i, 0, 1, low, high));
    inside.push(wall(inner, i, 1, 0, low, high));
    for (let k = 0; k < n; k++) {
      for (let row = (k + i) % 2; row < 2; row += 2) {
        squares.push(wall(lay, i, k / n, (k + 1) / n, low + ((high - low) * row) / 2, low + ((high - low) * (row + 1)) / 2));
      }
    }
  });
  const middle = [0, (low + high) / 2, 0];
  // the inside looks to the middle: its corners go the other way round
  return [outward(WEAVE[0], middle, ...base), outward(WEAVE[1], middle, ...squares), faces(INSIDE, ...inside)];
}

/** The rim that goes round the top. */
function rim() {
  const [out, inner] = [outline(0.012), outline(-0.036)];
  const [low, high] = [B.rim - 0.04, B.rim];
  const at = (p, y) => [p[0], y, p[1]];
  const top = out.map((_, i) => {
    const j = (i + 1) % out.length;
    return [at(out[i], high), at(inner[i], high), at(inner[j], high), at(out[j], high)];
  });
  const sides = (ring, from) => ring.map((_, i) => {
    const j = (i + 1) % ring.length;
    return outward(RIM, from(ring[i], ring[j]), [at(ring[i], low), at(ring[j], low), at(ring[j], high), at(ring[i], high)]);
  });
  const centre = [0, B.rim - 0.02, 0];
  return [
    outward(RIM, [0, -5, 0], ...top),
    ...sides(out, () => centre),
    // the inner side looks to the middle
    ...sides(inner, (a, b) => [(a[0] + b[0]), B.rim - 0.02, (a[1] + b[1])]),
  ];
}

/** A cushion across the basket, a little under the seat, so that a bottom rests in it: its top and its front. */
function bench(z) {
  const [x, y, d] = [0.3, B.bench - 0.02, 0.07];
  return faces(CREAM, [[-x, y, z + d], [x, y, z + d], [x, y, z - d], [-x, y, z - d]]);
}

/** The floor, the two benches and the underframe with its hooks. */
const floor = () => [
  faces(RIM, outline(-0.03).map(([x, z]) => [x, B.floor, z])),
  ...[0.18, -0.2].map((z) => bench(z - 0.02)),
  block('#3d5a80', [0, 0.17, 0], [0.38, 0.065, B.half * 2 - 0.02], true),
  // the coupling: one hook ahead, long enough to reach the basket or the kettle before it
  faces('#5b7a8c', [[-0.035, 0.19, B.half + 0.16], [0.035, 0.19, B.half + 0.16], [0.035, 0.19, B.half - 0.02], [-0.035, 0.19, B.half - 0.02]]),
];

/** The height of the cloth at `x` across. */
const hump = (x) => B.roof.top - ((B.roof.top - B.roof.edge) * (x * x)) / (B.roof.side * B.roof.side);

/** The cloth: stripes that run across, with a scalloped edge down both long sides, and cream underneath. */
function cloth(colour) {
  const { half, side, cut: corner } = B.roof;
  const stripes = 7;
  const across = [-side, -side / 3, side / 3, side];
  // the four corners of the cloth are cut off
  const trim = (x, z, low = 0) => [x, hump(x) - low, Math.sign(z) * Math.min(Math.abs(z), half - Math.max(0, Math.abs(x) - (side - corner)))];
  const top = [[], []];
  const drop = [[], []];
  for (let i = 0; i < stripes; i++) {
    const [z0, z1] = [-half + (2 * half * i) / stripes, -half + (2 * half * (i + 1)) / stripes];
    for (let k = 0; k < across.length - 1; k++) {
      const [x0, x1] = [across[k], across[k + 1]];
      top[i % 2].push([trim(x0, z0), trim(x0, z1), trim(x1, z1), trim(x1, z0)]);
    }
    for (const s of [-1, 1]) {
      const [a, b] = [Math.max(z0, corner - half), Math.min(z1, half - corner)];
      drop[i % 2].push([[s * side, hump(side), a], [s * side, hump(side), b], [s * side, hump(side) - 0.09, (a + b) / 2]]);
    }
  }
  const under = across.slice(1).map((x, k) => [trim(across[k], -half, 0.004), trim(x, -half, 0.004), trim(x, half, 0.004), trim(across[k], half, 0.004)]);
  const hem = [-half, half].flatMap((z) => across.slice(1).map((x, k) => [trim(across[k], z), trim(x, z), trim(x, z, 0.045), trim(across[k], z, 0.045)]));
  return [
    faces(colour, ...top[0]), faces(CREAM, ...top[1]), faces(CREAM, ...under),
    sheet(colour, ...drop[0], ...hem), sheet(CREAM, ...drop[1]),
  ];
}

/** Four posts and a small lamp that hangs under the cloth. */
const posts = () => [
  ...[1, -1].flatMap((s) => [1, -1].map((q) => {
    const foot = [[-0.02, -0.02], [0.02, -0.02], [0, 0.025]].map(([x, z]) => [s * B.posts[0] + x, q * B.posts[1] + z]);
    return prism(POST, foot, B.rim - 0.02, hump(B.posts[0]) - 0.005, true);
  })),
  paintFlat(new THREE.TetrahedronGeometry(0.075).translate(0, B.roof.top - 0.1, 0), LAMP),
];

const basket = (colour) => () => group(mesh([...walls(), ...rim(), ...floor(), ...cloth(colour), ...posts()]));

export default live('train-basket', Object.fromEntries(STRIPES.map((colour, i) => [`c${i}`, basket(colour)])));
