/**
 * @file Named places on a model that the bake writes down: seats, hats, lamps and the points a theme hangs
 * things from. A marker is an empty object; put it into the part that it moves with.
 */
import * as THREE from 'three';

function marker(kind, data, x, y, z, turn = 0) {
  const m = new THREE.Object3D();
  m.position.set(x, y, z);
  m.rotation.y = turn * Math.PI * 2;
  m.userData.marker = { kind, ...data };
  return m;
}

/**
 * Where somebody sits. `turn`: 0 looks to +z, a quarter to +x. The height is where the figure's floor comes.
 * @param {import('../../src/contracts/picture.js').SitName} [way]
 */
export const seat = (x, y, z, turn = 0, way = 'sit') => marker('seat', { way }, x, y, z, turn);

/** A straight run of fence from [x0, z0] to [x1, z1], `up` above the ground; its turn is the way it runs, a quarter to +x. */
export const fenceRun = ([x0, z0], [x1, z1], up = 0) =>
  marker('fence', { length: Math.hypot(x1 - x0, z1 - z0) }, x0, up, z0, Math.atan2(x1 - x0, z1 - z0) / (Math.PI * 2));

/** A light in the evening, with the radius of its glow in tiles. */
export const lamp = (x, y, z, radius = 1) => marker('lamp', { radius }, x, y, z);

/** Where a hat goes on a body. */
export const head = (x, y, z, turn = 0) => marker('head', {}, x, y, z, turn);

/** The highest points; `width`: what is free there. */
export const topPoint = (x, y, z, width = 0.2) => marker('top', { width }, x, y, z);

export const postPoint = (x, y, z, turn = 0) => marker('post', {}, x, y, z, turn);

/** On something upright seen from the front, such as the hub of a wheel. */
export const frontPoint = (x, y, z, turn = 0) => marker('front', {}, x, y, z, turn);

/** On the ground, inside the thing's own outline. The bake refuses one outside it. */
export const footPoint = (x, z, turn = 0) => marker('foot', {}, x, 0, z, turn);

/**
 * A row along an edge: a string hangs from each point to the next.
 * @param {[number, number, number, number?][]} points  x, height, z, turn
 */
export function rim(points) {
  const row = new THREE.Group();
  row.userData.rim = true;
  row.add(...points.map(([x, y, z, turn = 0]) => marker('rim', {}, x, y, z, turn)));
  return row;
}

/** A rim in a circle round (cx, cz). */
export const ringRim = (radius, y, n, cx = 0, cz = 0) =>
  rim(Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return [cx + Math.sin(a) * radius, y, cz + Math.cos(a) * radius, i / n];
  }));
