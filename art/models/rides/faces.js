/** @file Flat faces for a part that is drawn live: few triangles, every one of them kept. */
import * as THREE from 'three';
import { paintFlat } from '../../kit/colour.js';

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/**
 * Faces in one colour, each a list of corners in order round it, turned so that its front looks the way of `out`.
 * @param {[number[][], number[]][]} list [corners, out]
 */
export function facesOf(list, colour) {
  const points = list.flatMap(([corners, out]) => {
    const [a, b, c] = corners;
    const way = dot(cross(sub(b, a), sub(c, a)), out) < 0 ? [...corners].reverse() : corners;
    return way.slice(2).flatMap((p, i) => [way[0], way[i + 1], p].flat());
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.computeVertexNormals();
  return paintFlat(geometry, colour);
}

/** A round bar without ends from `a` to `b`, with `n` sides. */
export function barOf(a, b, radius, n, colour) {
  const from = new THREE.Vector3(...a);
  const way = new THREE.Vector3(...b).sub(from);
  const geometry = new THREE.CylinderGeometry(radius, radius, way.length(), n, 1, true);
  geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.clone().normalize()));
  geometry.translate(...from.addScaledVector(way, 0.5).toArray());
  return paintFlat(geometry, colour);
}

/** A small eight-sided bulb, bolt or eye. */
export function gemOf([x, up, y], r, colour) {
  const [l, rr, d, t, b, f] = [[x - r, up, y], [x + r, up, y], [x, up - r, y], [x, up + r, y], [x, up, y - r], [x, up, y + r]];
  return facesOf([
    [[t, rr, f], [1, 1, 1]], [[t, f, l], [-1, 1, 1]], [[t, l, b], [-1, 1, -1]], [[t, b, rr], [1, 1, -1]],
    [[d, f, rr], [1, -1, 1]], [[d, l, f], [-1, -1, 1]], [[d, b, l], [-1, -1, -1]], [[d, rr, b], [1, -1, -1]],
  ], colour);
}
