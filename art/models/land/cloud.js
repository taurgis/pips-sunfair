/**
 * @file The clouds over the areas that are closed: three shapes, so that a sky full of them is not a pattern, each in three
 * sizes for a cloud that drifts apart. A cloud is one skin round its puffs, so that no ink line runs through it: the bumps
 * show by their light. White on top, bluer below, round all the way, and flat underneath. The side that the evening sun
 * stands on has a colour of its own: white by day, and pink at dusk (render/land/mist.js).
 */
import { BufferAttribute, Color, SphereGeometry, Vector3 } from 'three';
import { group, mesh } from '../../kit/index.js';

const TOP = '#ffffff';
const SIDE = '#f2f8fc';
const UNDER = '#e3ecf2';
const EDGE = '#ffe6ee';
/** A surface that looks this way, to the left on the screen and a little up, is the edge on the side of the low sun. */
const SUNWARD = new Vector3(-0.66, 0.34, 0.67).normalize();

/** The middle that the skin is drawn round, and the flat bottom, both inside the biggest puff. */
const MIDDLE = new Vector3(0, 0.42, 0);
const BOTTOM = 0.1;

/** A puff: x, y, z, radius and how flat. */
const SHAPES = {
  cloud: [
    [0, 0.66, 0, 0.86, 0.84], [-0.84, 0.44, 0.16, 0.62, 0.76], [0.86, 0.48, 0.02, 0.68, 0.78],
    [0.14, 0.36, 0.56, 0.6, 0.66], [-0.3, 0.4, -0.42, 0.62, 0.72], [-1.3, 0.28, 0.06, 0.36, 0.72], [1.36, 0.28, 0.1, 0.36, 0.7],
  ],
  'cloud-two': [
    [-0.38, 0.72, 0, 0.78, 0.88], [0.6, 0.52, 0.1, 0.66, 0.82], [-1.12, 0.36, 0.08, 0.52, 0.72],
    [0.08, 0.36, 0.5, 0.64, 0.64], [1.22, 0.32, -0.04, 0.44, 0.74], [0.2, 0.36, -0.44, 0.62, 0.72],
  ],
  'cloud-three': [
    [0.02, 0.56, 0.02, 0.76, 0.78], [-0.74, 0.48, 0.14, 0.56, 0.78], [0.8, 0.42, 0.12, 0.54, 0.74],
    [0.46, 0.74, -0.18, 0.46, 0.86], [-0.16, 0.36, 0.5, 0.56, 0.62], [-1.2, 0.26, 0.02, 0.34, 0.72], [1.26, 0.26, 0.02, 0.32, 0.7],
  ],
};

const SIZES = { e: 1.45, m: 0.95, s: 0.55 };

/** How far from the middle, going the way `to`, a puff ends, and the way its surface looks there. Nothing if it is missed. */
const leave = ([x, y, z, r, flat], to) => {
  const radii = [r, r * flat, r * 0.86];
  const from = [(MIDDLE.x - x) / radii[0], (MIDDLE.y - y) / radii[1], (MIDDLE.z - z) / radii[2]];
  const way = [to.x / radii[0], to.y / radii[1], to.z / radii[2]];
  const a = way[0] ** 2 + way[1] ** 2 + way[2] ** 2;
  const b = 2 * (from[0] * way[0] + from[1] * way[1] + from[2] * way[2]);
  const root = b * b - 4 * a * (from[0] ** 2 + from[1] ** 2 + from[2] ** 2 - 1);
  if (root < 0) return undefined;
  const far = (-b + Math.sqrt(root)) / (2 * a);
  if (far <= 0) return undefined;
  const normal = new Vector3(...from.map((f, i) => (f + way[i] * far) / radii[i])).normalize();
  return { far, normal };
};

/** One skin round all the puffs. */
const skin = (puffs) => {
  const geometry = new SphereGeometry(1, 56, 36);
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const colour = new Float32Array(position.count * 3);
  const to = new Vector3();
  const paint = new Color();
  for (let i = 0; i < position.count; i++) {
    to.fromBufferAttribute(position, i).normalize();
    let best = { far: 0.2, normal: to.clone() };
    for (const puff of puffs) {
      const hit = leave(puff, to);
      if (hit && hit.far > best.far) best = hit;
    }
    const at = to.clone().multiplyScalar(best.far).add(MIDDLE);
    if (at.y < BOTTOM) {
      at.y = BOTTOM;
      best.normal.set(best.normal.x, -1, best.normal.z).normalize();
    }
    position.setXYZ(i, at.x, at.y, at.z);
    normal.setXYZ(i, best.normal.x, best.normal.y, best.normal.z);
    paint.set(best.normal.dot(SUNWARD) > 0.9 && at.y > 0.34 ? EDGE : at.y < 0.34 ? UNDER : best.normal.y > 0.6 ? TOP : SIDE);
    colour.set([paint.r, paint.g, paint.b], i * 3);
  }
  geometry.setAttribute('color', new BufferAttribute(colour, 3));
  return geometry;
};

const made = (puffs, scale) => () => {
  const thing = mesh([skin(puffs)]);
  thing.scale.setScalar(scale);
  return group(thing);
};

export default Object.entries(SHAPES).map(([name, puffs]) => ({
  name,
  set: 'common',
  outline: false,
  ride: { big: 0.5 },
  frames: Object.fromEntries(Object.entries(SIZES).map(([frame, scale]) => [frame, made(puffs, scale)])),
}));
