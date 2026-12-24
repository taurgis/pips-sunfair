/** @file The maths of round shapes: a bendable ball and a swept tube, both with smooth normals and a colour on every point. */
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);

/** Merge coincident vertices and recompute smooth normals (drops uv/normal). */
function smooth(geometry) {
  geometry.deleteAttribute('uv');
  geometry.deleteAttribute('normal');
  for (const name of Object.keys(geometry.attributes)) {
    if (name !== 'position') geometry.deleteAttribute(name);
  }
  const merged = mergeVertices(geometry, 1e-4);
  merged.computeVertexNormals();
  if (merged !== geometry) geometry.dispose();
  return merged;
}

const _a = new THREE.Color();
const _b = new THREE.Color();

/**
 * Paint a smoothed geometry.
 * @param {THREE.BufferGeometry} g indexed geometry with position + normal
 * @param {string|Function|{dark:string, light:string, masks?:Array, gradient?:number}} spec
 *   - string: solid colour
 *   - function (x,y,z,nx,ny,nz,out): writes out (THREE.Color)
 *   - object: fur shading. Colour = lerp(dark, light, t) where t blends height
 *     (bottom dark) and normal-up (undersides dark), then each mask
 *     { color, w(x,y,z,nx,ny,nz) -> 0..1 } is lerped on top.
 */
function paint(g, spec) {
  const pos = g.attributes.position;
  const nor = g.attributes.normal;
  const count = pos.count;
  const array = new Float32Array(count * 3);
  let fn;
  if (typeof spec === 'string') {
    _a.set(spec);
    fn = (x, y, z, nx, ny, nz, out) => out.copy(_a);
  } else if (typeof spec === 'function') {
    fn = spec;
  } else {
    g.computeBoundingBox();
    const minY = g.boundingBox.min.y;
    const span = Math.max(1e-5, g.boundingBox.max.y - minY);
    const dark = new THREE.Color(spec.dark);
    const light = new THREE.Color(spec.light);
    const gradient = spec.gradient ?? 0.55;
    const masks = (spec.masks || []).map((m) => ({ color: new THREE.Color(m.color), w: m.w }));
    fn = (x, y, z, nx, ny, nz, out) => {
      const t = clamp01(gradient * ((y - minY) / span) + (1 - gradient) * (ny * 0.5 + 0.5));
      out.copy(dark).lerp(light, t);
      for (const m of masks) {
        const w = m.w(x, y, z, nx, ny, nz);
        if (w > 0) out.lerp(m.color, w > 1 ? 1 : w);
      }
    };
  }
  for (let i = 0; i < count; i++) {
    fn(pos.getX(i), pos.getY(i), pos.getZ(i), nor.getX(i), nor.getY(i), nor.getZ(i), _b);
    array[i * 3] = _b.r;
    array[i * 3 + 1] = _b.g;
    array[i * 3 + 2] = _b.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(array, 3));
  return g;
}

const _m = new THREE.Matrix4();
const _e = new THREE.Euler();
function place(g, c, rot) {
  if (rot) g.applyMatrix4(_m.makeRotationFromEuler(_e.set(rot[0], rot[1], rot[2])));
  if (c) g.translate(c[0], c[1], c[2]);
  return g;
}

/**
 * Deformable ellipsoid. `shape(v, u)` may bend the scaled point v given the
 * unit-sphere point u (u.y = -1 bottom .. +1 top, u.z = +1 front).
 * Order: unit sphere -> radii -> shape -> rotate -> translate -> smooth -> paint.
 */
export function blob({ c = [0, 0, 0], r, seg, shape = null, rot = null }, color) {
  const g = new THREE.SphereGeometry(1, seg[0], seg[1]);
  const pos = g.attributes.position;
  const u = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    u.fromBufferAttribute(pos, i);
    v.set(u.x * r[0], u.y * r[1], u.z * r[2]);
    if (shape) shape(v, u);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  place(g, c, rot);
  return paint(smooth(g), color);
}

/**
 * Swept tube along a Catmull-Rom path with per-t radius and colour (tails,
 * spines, bushy tips). The first ring is capped (hidden inside the body) and
 * the last ring is closed to a point.
 * @param {{path:number[][], steps:number, ring:number, radius:(t:number)=>number,
 *   color:(t:number, theta:number, out:THREE.Color)=>void, wobble?:(t:number,theta:number)=>number}} o
 */
export function tube({ path, steps, ring: sides, radius, color, wobble = null }) {
  const curve = new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  const frames = curve.computeFrenetFrames(steps, false);
  const positions = [];
  const colors = [];
  const index = [];
  const p = new THREE.Vector3();
  const out = new THREE.Color();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    curve.getPoint(t, p);
    const n = frames.normals[i];
    const b = frames.binormals[i];
    for (let j = 0; j < sides; j++) {
      const th = (j / sides) * Math.PI * 2;
      const rr = radius(t) * (wobble ? 1 + wobble(t, th) : 1);
      positions.push(
        p.x + (n.x * Math.cos(th) + b.x * Math.sin(th)) * rr,
        p.y + (n.y * Math.cos(th) + b.y * Math.sin(th)) * rr,
        p.z + (n.z * Math.cos(th) + b.z * Math.sin(th)) * rr,
      );
      color(t, th, out);
      colors.push(out.r, out.g, out.b);
    }
  }
  for (let i = 0; i < steps; i++) {
    for (let j = 0; j < sides; j++) {
      const a = i * sides + j;
      const b2 = i * sides + ((j + 1) % sides);
      const c2 = (i + 1) * sides + j;
      const d = (i + 1) * sides + ((j + 1) % sides);
      index.push(a, b2, c2, b2, d, c2); // counter-clockwise seen from outside
    }
  }
  // closing fans: start cap and tip, both facing away from the tube
  const startCenter = positions.length / 3;
  curve.getPoint(0, p);
  positions.push(p.x, p.y, p.z);
  color(0, 0, out);
  colors.push(out.r, out.g, out.b);
  for (let j = 0; j < sides; j++) index.push(startCenter, (j + 1) % sides, j);
  const tipCenter = positions.length / 3;
  curve.getPoint(1, p);
  positions.push(p.x, p.y, p.z);
  color(1, 0, out);
  colors.push(out.r, out.g, out.b);
  const last = steps * sides;
  for (let j = 0; j < sides; j++) index.push(tipCenter, last + j, last + ((j + 1) % sides));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
