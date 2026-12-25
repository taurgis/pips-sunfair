/**
 * @file A flat face that looks to the front (+z) only: what is painted on the board of the story corner. It takes the
 * light as if it leaned back to the sky, so that it is bright by day, whichever way the sun is.
 */
import * as THREE from 'three';
import { paintFlat } from '../../kit/colour.js';

/** @param {[number, number][]} corners [x, height], counterclockwise as seen from the front */
export function faceOf(corners, z, colour) {
  const shape = new THREE.Shape(corners.map(([x, y]) => new THREE.Vector2(x, y)));
  const flat = new THREE.ShapeGeometry(shape).toNonIndexed().translate(0, 0, z);
  const normal = flat.attributes.normal;
  for (let i = 0; i < normal.count; i++) normal.setXYZ(i, 0, 0.82, 0.57);
  return paintFlat(flat, colour);
}
