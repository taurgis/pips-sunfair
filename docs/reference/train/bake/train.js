// The whistling kettle that pulls the picnic baskets. Everything looks at +z and stands with its wheels on y = 0 (the top of the rails).
import * as THREE from 'three';
import { INK, ball, both, cyl as cyl_, paintFlat } from './kit.js';
import { tube } from './lib/animal-geo.js';
import { SIMPLE, dot, fronts } from './train-simple.js';
const box = (w, h, d, r, color, at = [0, 0, 0]) => paintFlat(new THREE.BoxGeometry(w, h, d).translate(...at), color); const cyl = (a, b, h, c, at, n = 12) => cyl_(a, b, h, c, at, Math.min(n, 14));
const S = [8, 5], o = (c, r, col, rot, seg = S) => ball(c, r, col, { seg, ...(rot ? { rot } : {}) });
const pipe = (path, r0, r1, color, steps = 7, ring = 6) => tube({ path, steps, ring, radius: (t) => r0 + (r1 - r0) * t, color: (t, th, c) => c.set(color) });
const ringOf = (R, r, color, at, sx = 1, sz = 1, n = 14) => paintFlat(new THREE.TorusGeometry(R, r, 3, n).rotateX(Math.PI / 2).scale(sx, 1, sz).translate(...at), color);
const disc = (r, w, color, at, n = 12) => paintFlat(new THREE.CylinderGeometry(r, r, w, n).rotateZ(Math.PI / 2).translate(...at), color);
export const LAMP = '#ffd552'; // gives light in the evening
const RED = '#e84a3f', DEEP = '#c23631', CREAM = '#fff1d6', BRASS = '#f2b43c', WOOD = '#9a6238', NAVY = '#33558f', IRON = '#5b7a8c';
// only the side that shows: a wheel is a rim, a plate and its spokes
const plate = (r, x, z, color, q, n = 12) => paintFlat(new THREE.CircleGeometry(r, n).rotateY(Math.sign(x) * Math.PI / 2).translate(x + Math.sign(x) * q, r0, z), color); let r0 = 0;
const wheel = (r, x, z, color, spokes = 8, n = 12) => { r0 = r; return [paintFlat(new THREE.CylinderGeometry(r, r, 0.05, n, 1, true).rotateZ(Math.PI / 2).translate(x, r, z), color), plate(r, x, z, color, 0.025, n), plate(r * 0.8, x, z, CREAM, 0.03, n), ...Array.from({ length: spokes > 4 ? 2 : 0 }, (_, i) => paintFlat(new THREE.PlaneGeometry(0.05, r * 1.6).rotateY(Math.sign(x) * Math.PI / 2).rotateX(i * Math.PI / 2).translate(x + Math.sign(x) * 0.034, r, z), color)), plate(r * 0.28, x, z, BRASS, 0.04, 6)]; };
export const BIG = 0.17, AXLES = [0.3, -0.24], PIN = 0.095;
export const TRAIN_PARTS = {
  engine: () => [
    box(0.42, 0.1, 1.36, 0.03, NAVY, [0, 0.24, -0.02]), box(0.62, 0.05, 0.62, 0.02, NAVY, [0, 0.3, -0.44]), box(0.6, 0.12, 0.06, 0.025, DEEP, [0, 0.2, 0.68]), ...both((s) => [disc(0.045, 0.05, BRASS, [0, 0, 0], 10).rotateY(Math.PI / 2).translate(0.2 * s, 0.2, 0.735)]), ...both((s) => wheel(0.1, 0.24 * s, 0.56, NAVY, 4, 10)), ...both((s) => wheel(0.1, 0.24 * s, -0.56, NAVY, 4, 10)),
    // the kettle
    ball([0, 0.6, 0.16], [0.345, 0.33, 0.4], RED, { seg: [16, 10], shape: (v) => { if (v.y < -0.24) v.y = -0.24 + (v.y + 0.24) * 0.2; } }), paintFlat(new THREE.TorusGeometry(0.345, 0.028, 4, 16).rotateX(Math.PI / 2).scale(1, 1, 1.16).translate(0, 0.62, 0.16), CREAM), cyl(0.27, 0.3, 0.06, DEEP, [0, 0.34, 0.16], 22).scale(1, 1, 1.0), ringOf(0.21, 0.025, BRASS, [0, 0.885, 0.13]),
    ...[[-0.62, 0.42], [0.62, 0.42], [-1.0, 0.2], [1.0, 0.2], [-2.1, 0.42], [2.1, 0.42], [-1.45, 0.52], [1.45, 0.52], [-1.9, -0.32], [1.9, -0.32], [-1.3, -0.35], [1.3, -0.35], [-0.72, -0.36], [0.72, -0.36]].map(([a, e]) => fronts(dot(a, e, 0.045, 7))),
    // the spout is its nose and its chimney, and the two lamps look at you
    pipe([[0, 0.55, 0.45], [0, 0.63, 0.66], [0, 0.82, 0.72], [0, 1.0, 0.8]], 0.115, 0.062, RED, 5, 7), ringOf(0.07, 0.024, BRASS, [0, 1.005, 0.795], 1, 1, 10),
    ...both((s) => [o([0.185 * s, 0.72, 0.475], [0.098, 0.098, 0.05], BRASS, [0.25, 0.42 * s, 0].map((v) => -v * -1)), o([0.194 * s, 0.722, 0.505], [0.076, 0.076, 0.04], LAMP, [0.25, 0.42 * s, 0]), o([0.185 * s, 0.722, 0.55], [0.033, 0.04, 0.02], INK, null, [6, 4]), o([0.27 * s, 0.56, 0.43], [0.045, 0.03, 0.03], '#ff9d8f', [0, 0.6 * s, 0], [6, 4])]),
    // the bow of the kettle goes over the driver, with a wooden grip as a little roof
    pipe([[0, 0.8, 0.4], [0, 1.2, 0.36], [0, 1.4, 0.12], [0, 1.44, -0.2], [0, 1.4, -0.5], [0, 1.12, -0.7], [0, 0.55, -0.7]], 0.03, 0.03, BRASS, 9, 4), pipe([[0, 1.385, 0.14], [0, 1.435, -0.04], [0, 1.445, -0.24], [0, 1.41, -0.44]], 0.055, 0.055, WOOD, 4, 6), ...[[1.38, 0.15], [1.4, -0.46]].map(([y, z]) => o([0, y, z], [0.062, 0.062, 0.062], WOOD, null, [6, 4])),
    // where the driver sits
    ...both((s) => box(0.05, 0.24, 0.52, 0.02, RED, [0.3 * s, 0.43, -0.45])), box(0.6, 0.3, 0.05, 0.02, RED, [0, 0.46, -0.7]), ...both((s) => box(0.065, 0.04, 0.54, 0.018, CREAM, [0.3 * s, 0.56, -0.45])), box(0.62, 0.04, 0.065, 0.018, CREAM, [0, 0.62, -0.7]),
  ],
  lid: () => [ball([0, 0, 0], [0.2, 0.085, 0.2], CREAM, { seg: [12, 4] }), ringOf(0.195, 0.02, DEEP, [0, 0, 0], 1, 1, 12), o([0, 0.115, 0], [0.055, 0.055, 0.055], BRASS, null, [6, 4])],
  axle: () => both((s) => [...wheel(BIG, 0.25 * s, 0, NAVY).map((g) => g.translate(0, -BIG, 0)), disc(0.03, 0.09, IRON, [0.29 * s, PIN, 0], 5)]),
  rod: () => both((s) => box(0.03, 0.05, AXLES[0] - AXLES[1] + 0.1, 0.012, IRON, [0.325 * s, 0, (AXLES[0] + AXLES[1]) / 2])),
  car: () => { const L = 1.04, W = 0.66, y0 = 0.2, h = 0.3; const g = [box(0.4, 0.07, 1.14, 0.03, NAVY, [0, 0.17, 0]), box(W - 0.06, 0.05, L - 0.06, 0.02, '#b97f46', [0, y0 + 0.03, 0]), box(0.07, 0.05, 0.14, 0.02, IRON, [0, 0.19, 0.61])];
    for (const s of [-1, 1]) g.push(paintFlat(new THREE.PlaneGeometry(L, h).rotateY(-s * Math.PI / 2).translate(s * (W / 2 - 0.025), y0 + h / 2, 0), '#b97f46'), paintFlat(new THREE.PlaneGeometry(W, h).rotateY(s > 0 ? Math.PI : 0).translate(0, y0 + h / 2, s * (L / 2 - 0.025)), '#b97f46')); const A = '#dfab66', B = '#c48843'; const n = 7, m = 2; for (const s of [-1, 1]) for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const up = (i + j) % 2; g.push(paintFlat(new THREE.PlaneGeometry(L / n, h / m).rotateY(s * Math.PI / 2).translate(s * (W / 2 + 0.03), y0 + h * (j + 0.5) / m, L * ((i + 0.5) / n - 0.5)), up ? A : B)); } for (const s of [-1, 1]) for (let i = 0; i < 5; i++) for (let j = 0; j < m; j++) { const up = (i + j) % 2; g.push(paintFlat(new THREE.PlaneGeometry(W / 5, h / m).rotateY(s < 0 ? Math.PI : 0).translate(W * ((i + 0.5) / 5 - 0.5), y0 + h * (j + 0.5) / m, s * (L / 2 + 0.03)), up ? A : B)); }
    g.push(...both((s) => box(0.09, 0.055, L + 0.09, 0.026, '#a56a35', [s * W / 2, y0 + h + 0.01, 0])), ...[-1, 1].map((s) => box(W + 0.09, 0.055, 0.09, 0.026, '#a56a35', [0, y0 + h + 0.01, s * L / 2])), ...[0.2, -0.32].map((z) => box(W - 0.1, 0.06, 0.2, 0.025, CREAM, [0, y0 + 0.16, z])), ...both((s) => [-1, 1].map((q) => wheel(0.1, 0.24 * s, 0.34 * q, NAVY, 4, 8)).flat()));
    for (const s of [-1, 1]) for (const q of [-1, 1]) g.push(cyl(0.02, 0.02, 0.72, WOOD, [s * 0.31, 0.86, q * 0.48], 5)); g.push(o([0, 1.09, 0], [0.05, 0.06, 0.05], LAMP, null, [6, 4])); return g; },
  ...Object.fromEntries([['cloth0', '#ff6a55'], ['cloth1', '#3d8bf2'], ['cloth2', '#f7b52e']].map(([k, c]) => [k, () => cloth(c)])),
  ...SIMPLE,
  puff: () => [o([0, 0, 0], [1, 1, 1], '#ffffff', null, [6, 4])],
};
/** The striped cloth over a basket: one bent sheet with a scalloped edge, seen from above and from below. */
function cloth(c) { const g = []; const n = 7, m = 6, L = 1.16, W = 0.82; const y = (x) => 1.31 - 0.85 * x * x; const strip = (z0, z1, col) => { const P = [], M = [], I = []; for (let j = 0; j <= m; j++) { const x = W * (j / m - 0.5), s = 1.7 * x, l = Math.hypot(s, 1); for (const z of [z0, z1]) { P.push(x, y(x), z); M.push(s / l, 1 / l, 0); } } for (let j = 0; j < m; j++) { const a = j * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(M, 3)); q.setIndex(I); return paintFlat(q, col); };
  for (let i = 0; i < n; i++) { const col = i % 2 ? CREAM : c, z0 = L * (i / n - 0.5), z1 = L * ((i + 1) / n - 0.5); g.push(strip(z0, z1, col)); for (const s of [-1, 1]) { const x = s * W / 2, h = y(x); const q = new THREE.BufferGeometry(), zm = (z0 + z1) / 2; const pts = [[z0, 0], [z1, 0], [z1, -0.06], [zm, -0.11], [z0, -0.06]]; const P = [], tri = s > 0 ? [[0, 2, 1], [0, 3, 2], [0, 4, 3]] : [[0, 1, 2], [0, 2, 3], [0, 3, 4]]; for (const t of tri) for (const k of t) P.push(x, h + pts[k][1], pts[k][0]); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, k) => (k % 3 === 0 ? s : 0)), 3)); g.push(paintFlat(q, col)); } }
  return g; }
