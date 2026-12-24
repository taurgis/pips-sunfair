/**
 * @file Smooth skins for the giant elephant: a tube of rings (`loft`) whose size and place change from ring to
 * ring, and a flat ear that bends. Balls and cylinders alone give an animal made of sausages with seams; one skin
 * over the shoulders, the belly and the hips does not.
 */
import * as THREE from 'three';
import { paintFlat, tube } from '../../kit/index.js';

const lerp = (a, b, u) => a + (b - a) * u;
/** A value of a Catmull-Rom curve through four numbers. */
const spline = (a, b, c, d, u) => b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)));

/** `n` rings between the `rings`, each a list of numbers, smoothly. */
function between(rings, per) {
  const out = [];
  for (let i = 0; i + 1 < rings.length; i++) {
    const [a, b, c, d] = [rings[Math.max(0, i - 1)], rings[i], rings[i + 1], rings[Math.min(rings.length - 1, i + 2)]];
    for (let k = 0; k < per; k++) out.push(b.map((v, j) => spline(a[j], v, c[j], d[j], k / per)));
  }
  out.push(rings.at(-1));
  return out;
}

/**
 * Turns the normals towards the light above and in front, by `share`. On an upright leg the three steps of the light
 * would otherwise draw long ragged stripes.
 */
export function calmer(geometry, share) {
  const n = geometry.attributes.normal;
  const v = new THREE.Vector3();
  for (let i = 0; i < n.count; i++) {
    v.fromBufferAttribute(n, i).multiplyScalar(1 - share);
    v.x += 0.35 * share;
    v.y += 0.75 * share;
    v.z += 0.55 * share;
    v.normalize();
    n.setXYZ(i, v.x, v.y, v.z);
  }
  return geometry;
}

/** A surface from rows of points, each row a closed ring, with both ends shut. Normals are smooth. */
export function surface(rows, colour, caps = true) {
  const n = rows[0].length;
  const positions = rows.flatMap((row) => row.flat());
  const index = [];
  for (let i = 0; i + 1 < rows.length; i++) {
    for (let j = 0; j < n; j++) {
      const a = i * n + j, b = i * n + ((j + 1) % n), c = a + n, d = b + n;
      index.push(a, c, b, b, c, d);
    }
  }
  /* Without caps the normals at the ends stay those of the skin, so that no ring is seen where two pieces meet. */
  for (const [row, turn] of caps ? [[0, 1], [rows.length - 1, -1]] : []) {
    const middle = positions.length / 3;
    positions.push(...[0, 1, 2].map((k) => rows[row].reduce((sum, p) => sum + p[k], 0) / n));
    for (let j = 0; j < n; j++) {
      const a = row * n + j, b = row * n + ((j + 1) % n);
      index.push(...(turn > 0 ? [middle, a, b] : [middle, b, a]));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return paintFlat(g, colour);
}

/**
 * A skin over rings that stand upright, one behind the other from the back to the front.
 * A ring is [z, height of the middle, half width, up, down].
 */
export function barrel(rings, colour, { per = 5, round = 30 } = {}) {
  const rows = between(rings, per).map(([z, y, w, up, down]) => Array.from({ length: round }, (_, j) => {
    const a = (j / round) * Math.PI * 2;
    const c = Math.cos(a);
    return [Math.sin(a) * w, y + c * (c > 0 ? up : down), z];
  }));
  return surface(rows, colour);
}

/**
 * A leg: a skin round a smooth line through its joints, from inside the body to the sole. A joint is
 * [x, height, z, half thickness]. A piece of a leg is modelled downward from its hinge; with `floor` nothing goes
 * below the ground.
 */
export function limb(joints, colour, { per = 7, round = 24, calm = 0, floor = true, caps = true } = {}) {
  const line = between(joints, per);
  const normal = new THREE.Vector3(1, 0, 0);
  const along = new THREE.Vector3();
  const other = new THREE.Vector3();
  const rows = line.map(([x, y, z, r], i) => {
    const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]];
    along.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    normal.addScaledVector(along, -normal.dot(along)).normalize();
    other.crossVectors(along, normal);
    return Array.from({ length: round }, (_, j) => {
      const t = (-j / round) * Math.PI * 2;
      const c = Math.cos(t) * r, d = Math.sin(t) * r;
      const h = y + normal.y * c + other.y * d;
      return [x + normal.x * c + other.x * d, floor ? Math.max(0, h) : h, z + normal.z * c + other.z * d];
    });
  });
  return calmer(surface(rows, colour, caps), calm);
}

/** A tube along `path` whose half thickness follows `radii` (as many as wanted, from the root to the tip). */
export function swept(path, radii, colour, { steps = 40, ring = 12, stripe = null, every = 0 } = {}) {
  const at = (t) => {
    const f = t * (radii.length - 1);
    const i = Math.min(radii.length - 2, Math.floor(f));
    return lerp(radii[i], radii[i + 1], f - i);
  };
  const paint = (t, th, c) => c.set(stripe && every && t > 0.14 && t < 0.95 && Math.floor(t * steps) % every === 0 ? stripe : colour);
  return tube({ path, steps, ring, radius: at, color: paint });
}

/**
 * An ear: a thin flat shape with a rounded edge that bends away, in its own plane (u outward, v up), with the
 * front towards +z. `outline` goes round it, clockwise as seen from the front; `middle` is where the fan begins. Front and back have their own colour.
 */
export function earShape(outline, middle, front, back, { bend = 0.1, thick = 0.07, per = 5 } = {}) {
  const closed = [outline.at(-1), ...outline, outline[0], outline[1]];
  const edge = [];
  for (let i = 1; i + 2 < closed.length; i++) {
    for (let k = 0; k < per; k++) edge.push([0, 1].map((j) => spline(closed[i - 1][j], closed[i][j], closed[i + 1][j], closed[i + 2][j], k / per)));
  }
  const width = Math.max(...outline.map((p) => Math.abs(p[0])));
  /** A point at the share `s` of the way from the middle to the edge, on one side. */
  const point = ([u, v], s, side) => {
    const x = lerp(middle[0], u, s), y = lerp(middle[1], v, s);
    const curve = bend * (x / width) * (x / width) - 0.05 * s * s;
    return [x, y, curve + side * thick * 0.5 * Math.sqrt(Math.max(0, 1 - s * s * s * s))];
  };
  const shares = [0, 0.3, 0.55, 0.75, 0.9, 1];
  const face = (side, colour) => {
    const rows = shares.map((s) => edge.map((p) => point(p, s, side)));
    const n = edge.length;
    const positions = rows.flat(2);
    const index = [];
    for (let i = 0; i + 1 < rows.length; i++) {
      for (let j = 0; j < n; j++) {
        const a = i * n + j, b = i * n + ((j + 1) % n), c = a + n, d = b + n;
        index.push(...(side > 0 ? [a, b, c, b, d, c] : [a, c, b, b, c, d]));
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    return paintFlat(g, colour);
  };
  return [face(1, front), face(-1, back)];
}
