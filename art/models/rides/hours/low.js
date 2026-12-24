/**
 * @file Shapes of few triangles for what is drawn live at the Sun Clock: a ride with its riders may only have so many
 * (docs/how-to.md, "How to make a ride").
 */
import * as THREE from 'three';
import { paintFlat, tube } from '../../../kit/index.js';

/** A small round thing: a body, a head, an eye. 32 triangles, or 8 with `detail` 0, shaded as a ball. */
export function pea(c, r, colour, detail = 1) {
  const g = new THREE.OctahedronGeometry(1, detail);
  const at = g.attributes.position;
  const normals = new Float32Array(at.count * 3);
  for (let i = 0; i < at.count; i++) {
    const n = [at.getX(i) / r[0], at.getY(i) / r[1], at.getZ(i) / r[2]];
    const length = Math.hypot(...n);
    normals.set([n[0] / length, n[1] / length, n[2] / length], i * 3);
  }
  g.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  return paintFlat(g.scale(...r).translate(...c), colour);
}

/** A block with sharp edges: 12 triangles. */
export const block = (w, h, d, colour, p) => paintFlat(new THREE.BoxGeometry(w, h, d).translate(...p), colour);

/** A round bar along points, four sides. */
export function stick(path, r, colour, steps = 3) {
  const geometry = tube({ path, steps, ring: 4, radius: () => r, color: (t, th, out) => out.set(colour.hex ?? colour) });
  return colour.hex ? paintFlat(geometry, colour) : geometry;
}

/** A round bar that thins from `r` to `tip`: a tail, a feeler, a neck. */
export function taper(path, r, tip, colour, steps = 3) {
  const geometry = tube({ path, steps, ring: 4, radius: (t) => r + (tip - r) * t, color: (t, th, out) => out.set(colour) });
  return geometry;
}

/** A flat blade through points in one plane, seen from both sides: a wing, an ear, a comb. 2 triangles for each point after two. */
export function blade(points, colour) {
  const at = [];
  for (let i = 1; i + 1 < points.length; i++) {
    at.push(...points[0], ...points[i], ...points[i + 1]);
    at.push(...points[0], ...points[i + 1], ...points[i]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.computeVertexNormals();
  return paintFlat(g, colour);
}
