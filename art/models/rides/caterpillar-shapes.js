/** @file Shapes that only the caterpillar train needs: walls and lids that follow a ring's rounded outline, flat bands, and
 * shapes of few triangles for what moves. */
import * as THREE from 'three';
import { paintFlat, tube } from '../../kit/index.js';

/** A surface through rows of points, each row with as many. Seen from where the rows go up and the points go round left. */
export function skin(rows, colour) {
  const n = rows[0].length;
  const at = [];
  const index = [];
  for (const row of rows) for (const p of row) at.push(...p);
  for (let j = 0; j + 1 < rows.length; j++) {
    for (let i = 0; i + 1 < n; i++) {
      const [a, b, c, d] = [j * n + i, j * n + i + 1, (j + 1) * n + i, (j + 1) * n + i + 1];
      index.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return paintFlat(g, colour);
}

/*
 * What moves is drawn live, and a ride may only have so many triangles (docs/how-to.md, "How to make a ride"): these
 * have few.
 */

/** A small round thing: an eye, a foot, a lamp. 32 triangles, or 8 with `detail` 0, shaded as a ball. */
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

/** A flat board seen from above: 2 triangles. */
export const plank = (w, d, colour, [x, y, z]) =>
  paintFlat(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, y, z), colour);

/** A block with sharp edges: 12 triangles. */
export const block = (w, h, d, colour, p) => paintFlat(new THREE.BoxGeometry(w, h, d).translate(...p), colour);

/** A round bar along points, four sides. */
export function stick(path, r, colour, steps = 6) {
  const geometry = tube({ path, steps, ring: 4, radius: () => r, color: (t, th, out) => out.set(colour.hex ?? colour) });
  return colour.hex ? paintFlat(geometry, colour) : geometry;
}
