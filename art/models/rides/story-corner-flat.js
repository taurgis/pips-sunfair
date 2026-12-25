/** @file A flat face that looks to the front (+z) only: what is painted on the board of the story corner. */
import * as THREE from 'three';
import { paintFlat } from '../../kit/colour.js';

/** @param {[number, number][]} corners [x, height], counterclockwise as seen from the front */
export function faceOf(corners, z, colour) {
  const shape = new THREE.Shape(corners.map(([x, y]) => new THREE.Vector2(x, y)));
  const flat = new THREE.ShapeGeometry(shape).toNonIndexed().translate(0, 0, z);
  return paintFlat(flat, colour);
}
