/**
 * @file The two ends of the swing boat's boat (docs/rides/swing-boat.md), our own: at the bow a wooden sea horse
 * with a lantern under its snout, at the stern its curled tail with a pennant. Flat faces in the upright plane
 * through the middle of the boat, outward of where the rods come down and of the benches. Places are from the axle.
 */
import { glowing, INK, role } from '../../kit/index.js';
import { AXLE } from '../../../src/render/rides/swing-boat.js';
import { barOf, facesOf, gemOf } from './faces.js';

const BULB = glowing('#ffe06b');

/** A carved band along [x, height, half its breadth, half its thickness], closed at both ends. */
function band(path, colour) {
  const ring = path.map(([x, height, breadth, thick], i) => {
    const [a, b] = [path[Math.max(0, i - 1)], path[Math.min(path.length - 1, i + 1)]];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [nx, nh] = [-(b[1] - a[1]) / length, (b[0] - a[0]) / length];
    const up = height - AXLE;
    return {
      normal: [nx, nh, 0],
      points: [[x + nx * breadth, up + nh * breadth, -thick], [x + nx * breadth, up + nh * breadth, thick],
        [x - nx * breadth, up - nh * breadth, thick], [x - nx * breadth, up - nh * breadth, -thick]],
    };
  });
  const faces = [];
  for (let i = 0; i + 1 < ring.length; i++) {
    const [p, q] = [ring[i], ring[i + 1]];
    const [nx, nh] = p.normal;
    const outs = [[nx, nh, 0], [0, 0, 1], [-nx, -nh, 0], [0, 0, -1]];
    outs.forEach((out, side) => {
      const next = (side + 1) % 4;
      faces.push([[p.points[side], q.points[side], q.points[next], p.points[next]], out]);
    });
  }
  const way = (a, b) => [path[b][0] - path[a][0], path[b][1] - path[a][1], 0];
  const last = path.length - 1;
  faces.push([ring[0].points, way(1, 0)], [ring[last].points, way(last - 1, last)]);
  return facesOf(faces, colour);
}

/** Flat on both sides: a fin or a pennant, corners as [x, height]. */
function leaf(corners, colour) {
  const points = corners.map(([x, height]) => [x, height - AXLE, 0]);
  return facesOf([[points, [0, 0, 1]], [[...points].reverse(), [0, 0, -1]]], colour);
}

/** The back of the neck, which whoever rides behind it looks at: a golden band over each stretch and a mane of tufts. */
function back(neck) {
  const bands = [];
  const tufts = [];
  for (let i = 0; i < 4; i++) {
    const [a, b] = [neck[i], neck[i + 1]];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = [-(b[1] - a[1]) / length, (b[0] - a[0]) / length];
    // A point of the face towards the stern, `u` of the way along this stretch, `out` before it.
    const on = (u, z, out) => [a[0] + (b[0] - a[0]) * u + n[0] * (a[2] + (b[2] - a[2]) * u + out),
      a[1] + (b[1] - a[1]) * u + n[1] * (a[2] + (b[2] - a[2]) * u + out) - AXLE, z * (a[3] + (b[3] - a[3]) * u)];
    bands.push([[on(0.15, -1, 0.004), on(0.15, 1, 0.004), on(0.42, 1, 0.004), on(0.42, -1, 0.004)], [n[0], n[1], 0]]);
    const tip = on(0.95, 0, 0.055);
    const [low, left, right] = [on(0.6, 0, 0), on(0.88, -0.45, 0), on(0.88, 0.45, 0)];
    tufts.push([[low, left, tip], [n[0], n[1], -1]], [[low, tip, right], [n[0], n[1], 1]], [[left, right, tip], [0, 1, 0]]);
  }
  return [facesOf(bands, role('trim')), facesOf(tufts, role('roof2'))];
}

function seaHorse() {
  const neck = [
    [1.13, 0.98, 0.05, 0.075], [1.23, 1.09, 0.07, 0.085], [1.27, 1.24, 0.065, 0.078], [1.23, 1.39, 0.055, 0.072],
    [1.21, 1.52, 0.065, 0.08], [1.28, 1.61, 0.11, 0.115], [1.38, 1.6, 0.085, 0.1], [1.46, 1.52, 0.045, 0.055],
    [1.58, 1.46, 0.038, 0.05],
  ];
  const fins = [[[1.19, 1.12], [1.1, 1.2], [1.21, 1.23]], [[1.2, 1.27], [1.09, 1.36], [1.18, 1.39]],
    [[1.17, 1.43], [1.06, 1.53], [1.16, 1.57]], [[1.2, 1.67], [1.19, 1.8], [1.3, 1.72]], [[1.3, 1.71], [1.34, 1.83], [1.4, 1.68]]];
  return [
    band(neck, role('car2')),
    ...back(neck),
    ...fins.map((corners) => leaf(corners, role('roof2'))),
    ...[-1, 1].flatMap((s) => [
      gemOf([1.32, 1.63 - AXLE, s * 0.11], 0.045, '#f2f8fc'),
      gemOf([1.335, 1.63 - AXLE, s * 0.142], 0.024, INK),
    ]),
    barOf([1.52, 1.45 - AXLE, 0], [1.52, 1.37 - AXLE, 0], 0.008, 3, INK),
    gemOf([1.52, 1.33 - AXLE, 0], 0.05, BULB),
  ];
}

function tail() {
  const curl = [
    [-1.13, 0.98, 0.05, 0.075], [-1.25, 1.11, 0.07, 0.078], [-1.3, 1.29, 0.065, 0.07], [-1.24, 1.44, 0.058, 0.062],
    [-1.12, 1.48, 0.048, 0.055], [-1.04, 1.39, 0.038, 0.046], [-1.09, 1.3, 0.028, 0.038], [-1.17, 1.33, 0.014, 0.025],
  ];
  return [
    band(curl, role('car2')),
    barOf([-1.27, 1.43 - AXLE, 0], [-1.3, 1.82 - AXLE, 0], 0.012, 4, role('post')),
    leaf([[-1.3, 1.82], [-1.296, 1.66], [-1.56, 1.73]], role('roof1')),
  ];
}

export const ends = () => [...seaHorse(), ...tail()];
