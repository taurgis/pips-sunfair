// Soft-toy models for the three sketches, made with the modelling kit of Pip's Pocket Forts. Boards stand upright: x right, y up, z to you.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { blob, tube } from './lib/animal-geo.js';
import { createOutlineMaterial } from './lib/materials.js';

export const INK = '#173f45';
const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
const ink = createOutlineMaterial({ thickness: 0.028 });
const inkThin = createOutlineMaterial({ thickness: 0.014 });
const C = (h) => new THREE.Color(h);
export const dark = (h, k = 0.72) => `#${C(h).multiplyScalar(k).getHexString()}`;
export const light = (h, k = 0.3) => `#${C(h).lerp(C('#ffffff'), k).getHexString()}`;
export const soft = (h) => ({ dark: dark(h, 0.76), light: light(h, 0.14) });
export function paintFlat(g, color) {
  const c = C(color); const n = g.attributes.position.count; const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
export function mesh(geos, { line = ink, cast = true } = {}) {
  const flat = geos.map((g) => { const c = g.index ? g.toNonIndexed() : g; c.deleteAttribute('uv'); return c; });
  const m = new THREE.Mesh(mergeGeometries(flat, false), skin); m.castShadow = cast; m.receiveShadow = true;
  if (line) m.add(new THREE.Mesh(m.geometry, line)); return m;
}
export const thin = { line: inkThin };
export const B = (c, r, color, extra = {}) => blob({ c, r, seg: [18, 13], ...extra }, typeof color === 'string' ? soft(color) : color);
export const ball = (c, r, color, extra = {}) => blob({ c, r, seg: [12, 9], ...extra }, color);
export const blobOf = (c, r, color, rot) => ball(c, r, color, { rot });
export const box = (w, h, d, r, color, at = [0, 0, 0]) => paintFlat(new RoundedBoxGeometry(w, h, d, 3, r).translate(...at), color);
export const cyl = (r1, r2, h, color, at = [0, 0, 0], n = 28) => paintFlat(new THREE.CylinderGeometry(r1, r2, h, n).translate(...at), color);
/** A coin that looks at you. */
export const coin = (r, h, color, at = [0, 0, 0], n = 32) => paintFlat(new THREE.CylinderGeometry(r, r, h, n).rotateX(Math.PI / 2).translate(...at), color);
export const both = (fn) => [fn(1), fn(-1)].flat();
const flat = (shape, color, z = 0, k = 1) => paintFlat(new THREE.ShapeGeometry(shape, 24).scale(k, k, 1).translate(0, 0, z), color);
export const thick = (shape, depth, color, { z = 0, bevel = 0.04, seg = 14 } = {}) => paintFlat(new THREE.ExtrudeGeometry(shape, { depth: depth - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 3, curveSegments: seg }).translate(0, 0, z + bevel), color);
/** Eyes that look at you, with a shine. */
export const eyes = (x, y, z, r, gap = 0) => both((s) => [
  ball([x * s, y, z], [r, r * 1.12, r * 0.55], '#ffffff'), ball([(x - gap) * s, y - r * 0.06, z + r * 0.34], [r * 0.64, r * 0.76, r * 0.36], INK), ball([(x - gap) * s + r * 0.24, y + r * 0.34, z + r * 0.64], [r * 0.24, r * 0.24, r * 0.14], '#ffffff'),
]);

// ---- things around ------------------------------------------------------------------------------------
export function daisy(color = '#ffffff', tall = 0.4) {
  const petals = Array.from({ length: 8 }, (_, k) => blob({ c: [Math.cos(k * 0.785) * 0.14, tall + Math.sin(k * 0.785) * 0.14, 0], r: [0.1, 0.055, 0.03], seg: [8, 5], rot: [0, 0, k * 0.785] }, color));
  return mesh([...petals, ball([0, tall, 0.03], [0.085, 0.085, 0.045], '#ffc53d'), cyl(0.022, 0.026, tall, '#4d9a3f', [0, tall / 2, -0.02], 7), ball([0.09, tall * 0.4, 0], [0.1, 0.035, 0.03], '#5fb14b', { rot: [0, 0, 0.5] })], { ...thin, cast: false });
}
export function bush(r, color = '#5db554', dots = null) {
  return mesh([B([0, r * 0.75, 0], [r * 0.9, r * 0.82, r * 0.6], color), B([-r * 0.7, r * 0.45, r * 0.15], [r * 0.6, r * 0.52, r * 0.5], color), B([r * 0.7, r * 0.42, r * 0.1], [r * 0.62, r * 0.5, r * 0.5], color), ...(dots ? [[0.2, 1.1, 0.5], [-0.45, 0.85, 0.5], [0.65, 0.6, 0.55], [-0.85, 0.5, 0.6], [0.05, 0.6, 0.62]].map(([x, y, z]) => ball([x * r, y * r, z * r], [0.09, 0.09, 0.06], dots)) : [])]);
}
/** A rounded branch between two points. */
export function limbTo(a, b, r0, r1, color) { return tube({ path: [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.1, (a[2] + b[2]) / 2], b], steps: 8, ring: 12, radius: (t) => r0 + (r1 - r0) * t, color: (t, th, o) => o.set(color) }); }
