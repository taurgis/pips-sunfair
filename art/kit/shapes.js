/**
 * @file The shapes that models are made of. A model stands on y = 0 and looks at +z. One unit is one tile
 * (about 1.2 m); x runs to the right and down on the screen, z to the left and down.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { INK, hexOf, paintFlat, setSlot, soft } from './colour.js';
import { blob, tube as sweep } from './animal-geo.js';

/** Merges shapes into one mesh. The ink line round it is drawn by the bake. */
export function mesh(geometries) {
  const flat = geometries.map((g) => {
    const c = g.index ? g.toNonIndexed() : g;
    c.deleteAttribute('uv');
    if (!c.attributes.slot) setSlot(c, 0);
    return c;
  });
  return new THREE.Mesh(mergeGeometries(flat, false), new THREE.MeshBasicMaterial({ vertexColors: true }));
}

export function group(...parts) {
  const g = new THREE.Group();
  if (parts.length) g.add(...parts);
  return g;
}

/** Moves a part to a place, turned by `ry` (radians round y) and scaled. */
export function at(object, x, y, z, ry = 0, scale = 1) {
  object.position.set(x, y, z);
  object.rotation.y = ry;
  object.scale.setScalar(scale);
  return object;
}

/** A part that others walk or stand on. It is baked apart and drawn before everybody. */
export function floor(object) {
  object.userData.floor = true;
  return object;
}

/** A round shape from a colour, a pair of shades { dark, light }, or a role. */
function round(c, r, colour, extra) {
  // A role or a lamp, not a pair of shades.
  if (colour?.hex) return paintFlat(blob({ c, r, ...extra }, colour.hex), colour);
  return blob({ c, r, ...extra }, colour);
}

/** A soft round shape: a ball with radii `r`, darker below and lighter on top. */
export const softBall = (c, r, colour, extra = {}) =>
  round(c, r, typeof colour === 'string' ? soft(colour) : colour, { seg: [18, 13], ...extra });

export const ball = (c, r, colour, extra = {}) => round(c, r, colour, { seg: [12, 9], ...extra });
/** A small ball with few points, for eyes, knobs and paws. */
export const nub = (c, r, colour, rot) => ball(c, r, colour, { seg: [9, 6], ...(rot ? { rot } : {}) });

export const box = (w, h, d, r, colour, p = [0, 0, 0]) => paintFlat(new RoundedBoxGeometry(w, h, d, 3, r).translate(...p), colour);
export const cyl = (r1, r2, h, colour, p = [0, 0, 0], n = 28) =>
  paintFlat(new THREE.CylinderGeometry(r1, r2, h, n).translate(...p), colour);
export const cone = (r, h, colour, p = [0, 0, 0], n = 24, open = false) =>
  paintFlat(new THREE.ConeGeometry(r, h, n, 1, open).translate(...p), colour);

export const donut = (R, r, colour, p = [0, 0, 0], rot = [0, 0, 0], arc = Math.PI * 2, n = 40) =>
  paintFlat(
    new THREE.TorusGeometry(R, r, 8, n, arc)
      .rotateX(rot[0])
      .rotateY(rot[1])
      .rotateZ(rot[2])
      .translate(...p),
    colour,
  );

/** A roof or cloth in stripes. */
export const striped = (r, h, y, a, b, n = 16) =>
  Array.from({ length: n }, (_, i) => {
    const g = new THREE.ConeGeometry(r, h, 2, 1, true, (i / n) * Math.PI * 2, (Math.PI * 2) / n);
    return paintFlat(g.translate(0, y, 0), i % 2 ? a : b);
  });

/** A rounded tube along points. `radius` and `color` may be functions of how far along, 0 to 1; `color` may be a role. */
export function tube({ path, steps, ring, radius, color }) {
  if (color?.hex) return paintFlat(sweep({ path, steps, ring, radius, color: (t, th, out) => out.set(color.hex) }), color);
  return sweep({ path, steps, ring, radius, color });
}

export function rod(path, r, colour, steps = 10) {
  const geometry = tube({ path, steps, ring: 8, radius: () => r, color: (t, th, out) => out.set(hexOf(colour)) });
  return colour?.hex ? paintFlat(geometry, colour) : geometry;
}

/** Both sides: calls `fn` with 1 and -1. */
export const both = (fn) => [fn(1), fn(-1)].flat();

/** Two eyes that look to +z. */
export const look = (y, z, x = 0.075, r = 0.032) => both((s) => nub([x * s, y, z], [r, r * 1.2, r * 0.6], INK));
