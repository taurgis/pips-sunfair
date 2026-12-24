// What a theme hangs up, puts down and wears. A few small pieces for each theme; js/dress.js puts them on the fixed points of every ride.
import * as THREE from 'three';
import { INK, at, both, box, cone, cyl, donut, group, mesh, nub, thin, tube } from './figures.js';
import { ball, thick } from './kit.js';
const TAU = Math.PI * 2, FRONT = Math.PI / 4, o = nub, N = { ...thin }, plain = { line: null };
const big = (c, r, col, x = {}) => ball(c, r, col, { seg: [18, 12], ...x });
const rod = (path, r, col, steps = 10) => tube({ path, steps, ring: 8, radius: () => r, color: (t, th, c) => c.set(col) });
const front = (list) => list.map((g) => g.rotateY(FRONT)); // looks at who plays
const shape = (pts) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); return s; };
const star = (r, k = 0.46) => shape(Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5, q = i % 2 ? r * k : r; return [Math.sin(a) * q, Math.cos(a) * q]; }));
/** Colours that give light in the evening. */
export const LAMPS = ['#fff1a8', '#ff5b4f', '#6fe08a', '#7cc8ff', '#ffb03a', '#ff8a2a', '#c58bff', '#b9f25c', '#ffe58a', '#f23a33', '#ffcf5a'];
const bulb = (c, r = 0.05) => mesh([o([0, 0, 0], [r, r * 1.15, r], c)], plain);
/** A post with a ring of colour, for rides without a roof. */
const post = (h, a, b, w = 0.055, n = 7) => Array.from({ length: n }, (_, i) => cyl(w, w, h / n, i % 2 ? a : b, [0, (i + 0.5) * h / n, 0], 9));

// ---- Christmas
const fir = (h, c = '#2f8f5b', d = '#277a4d') => [cyl(0.07 * h, 0.09 * h, 0.24 * h, '#8a5a34', [0, 0.1 * h, 0], 8), ...[[0.42, 0.42, 0.38], [0.34, 0.38, 0.6], [0.24, 0.34, 0.82]].map(([r, q, y], i) => cone(r * h, q * h, i % 2 ? d : c, [0, y * h, 0], 14))];
const lit = (h, n, cols, r = 0.045) => Array.from({ length: n }, (_, i) => { const u = (i + 0.5) / n, a = i * 2.4; const y = 0.24 + u * 0.7, w = (0.42 - u * 0.36) * 1.0; return o([Math.sin(a) * w * h, y * h, Math.cos(a) * w * h], [r, r, r], cols[i % cols.length]); });
const gift = (x, z, s, c, r) => [box(s, s * 0.8, s, 0.02, c, [x, s * 0.4, z]), box(s * 1.03, s * 0.82, s * 0.2, 0.01, r, [x, s * 0.41, z]), box(s * 0.2, s * 0.82, s * 1.03, 0.01, r, [x, s * 0.41, z]), ...both((q) => o([x + q * s * 0.16, s * 0.9, z], [s * 0.17, s * 0.12, s * 0.1], r))];
const bow = (c, y = 0) => [...both((s) => o([0.08 * s, y, 0], [0.085, 0.06, 0.03], c, [0, 0, 0.4 * s])), ...both((s) => o([0.045 * s, y - 0.1, 0], [0.03, 0.08, 0.02], c, [0, 0, 0.35 * s])), o([0, y, 0.02], [0.035, 0.035, 0.03], '#ffd23e')];
const xmas = {
  l0: () => bulb('#fff1a8'), l1: () => bulb('#ff5b4f'), l2: () => bulb('#7cc8ff'),
  cord: () => mesh([o([0, 0, 0], [0.085, 0.075, 0.085], '#2f8f5b'), o([0.04, 0.03, 0.03], [0.05, 0.05, 0.05], '#3da56b')], plain),
  hang: () => mesh(front(bow('#e23b3f')), plain),
  top: () => mesh(front([thick(star(0.36), 0.12, '#ffe58a', { z: -0.06, bevel: 0.03 }).translate(0, 0.36, 0)]), N),
  hub: () => mesh([thick(star(0.42), 0.1, '#ffe58a', { z: 0, bevel: 0.03 })], N),
  post: () => mesh([...post(1.5, '#e23b3f', '#ffffff', 0.06, 9), o([0, 1.55, 0], [0.11, 0.11, 0.11], '#ffffff')], N),
  foot0: () => mesh([...fir(1.5), ...lit(1.5, 16, ['#fff1a8', '#ff5b4f', '#7cc8ff']), ...front([thick(star(0.17), 0.07, '#ffe58a', { z: -0.03, bevel: 0.015 }).translate(0, 1.62, 0)])], N),
  foot1: () => mesh([...gift(-0.12, 0.05, 0.34, '#e23b3f', '#ffd23e'), ...gift(0.2, 0.2, 0.24, '#ffffff', '#2f8f5b'), ...gift(0.12, -0.2, 0.28, '#2f8f5b', '#ffffff')], N),
  lamp: () => mesh([donut(0.13, 0.05, '#2f8f5b', [0, 0, 0], [0, 0, 0], TAU, 14), ...bow('#e23b3f', -0.13).map((g) => g.scale(0.8, 0.8, 0.8))].map((g) => g.rotateY(FRONT)), plain),
  hat: () => mesh([cone(0.13, 0.24, '#e23b3f', [0, 0.13, 0], 10), donut(0.12, 0.04, '#ffffff', [0, 0.02, 0], [Math.PI / 2, 0, 0], TAU, 12), o([0, 0.27, 0], [0.05, 0.05, 0.05], '#ffffff')], plain),
  pip: () => mesh([cone(0.21, 0.36, '#e23b3f', [0, 0.2, 0], 12).rotateZ(-0.12), donut(0.2, 0.055, '#ffffff', [0, 0.02, 0], [Math.PI / 2, 0, 0], TAU, 16), o([0.05, 0.4, 0], [0.075, 0.075, 0.075], '#ffffff')], plain),
  giant: () => mesh([cone(0.62, 1.0, '#e23b3f', [0, 0.55, 0], 18).rotateZ(-0.12), donut(0.6, 0.15, '#ffffff', [0, 0.08, 0], [Math.PI / 2, 0, 0], TAU, 24), big([0.13, 1.12, 0], [0.2, 0.2, 0.2], '#ffffff')], N),
  wonder: () => mesh([...fir(4.4), ...lit(4.4, 90, ['#fff1a8', '#ff5b4f', '#7cc8ff', '#fff1a8'], 0.075), ...front([thick(star(0.42), 0.14, '#ffe58a', { z: -0.07, bevel: 0.03 }).translate(0, 4.62, 0)]), ...[0, 1, 2, 3, 4, 5].flatMap((i) => { const a = i * TAU / 6 + 0.3; return gift(Math.sin(a) * 1.75, Math.cos(a) * 1.75, 0.42 + (i % 3) * 0.08, ['#e23b3f', '#ffffff', '#ffd23e'][i % 3], ['#ffd23e', '#e23b3f', '#2f8f5b'][i % 3]); })], N),
};
// ---- Chinese New Year: red and gold, lanterns, plum blossom, mandarin trees. No signs, because we cannot check them, and no costumes.
const lantern = (r, y = 0, tail = true) => [big([0, y, 0], [r, r * 0.86, r], '#f23a33'), ...[-2, -1, 0, 1, 2].map((k) => donut(r * 0.99, r * 0.045, '#ffcf5a', [0, 0, 0], [0, k * 0.62 + FRONT, 0], Math.PI, 14).rotateZ(0).scale(1, 0.87, 1).translate(0, y, 0)), cyl(r * 0.48, r * 0.48, r * 0.22, '#f2b52c', [0, y + r * 0.88, 0], 12), cyl(r * 0.48, r * 0.48, r * 0.22, '#f2b52c', [0, y - r * 0.88, 0], 12), ...(tail ? [cyl(r * 0.07, r * 0.2, r * 0.75, '#e0282e', [0, y - r * 1.4, 0], 7)] : [])];
const plum = (r, c = '#ff8fae', z = 0) => [...Array.from({ length: 5 }, (_, i) => { const a = i * TAU / 5; return ball([Math.sin(a) * r * 0.55, Math.cos(a) * r * 0.55, z], [r * 0.42, r * 0.46, 0.05], c, { seg: [10, 7], rot: [0, 0, -a] }); }), o([0, 0, z + 0.05], [r * 0.24, r * 0.24, 0.05], '#ffcf5a')];
const lny = {
  l0: () => bulb('#ffcf5a', 0.04), cord: () => mesh([o([0, 0, 0], [0.045, 0.04, 0.045], '#f2b52c')], plain),
  hang: () => mesh(lantern(0.15, -0.16), plain), top: () => mesh(lantern(0.34, 0.42, false), N),
  hub: () => mesh(plum(0.6, '#ffd9e4'), N),
  post: () => mesh([cyl(0.055, 0.065, 1.5, '#d4252b', [0, 0.75, 0], 9), donut(0.07, 0.03, '#f2b52c', [0, 0.12, 0], [Math.PI / 2, 0, 0], TAU, 12), donut(0.07, 0.03, '#f2b52c', [0, 1.3, 0], [Math.PI / 2, 0, 0], TAU, 12), o([0, 1.55, 0], [0.1, 0.1, 0.1], '#f2b52c')], N),
  foot0: () => mesh([cyl(0.3, 0.22, 0.34, '#d4252b', [0, 0.17, 0], 16), donut(0.3, 0.035, '#f2b52c', [0, 0.34, 0], [Math.PI / 2, 0, 0], TAU, 18), cyl(0.05, 0.06, 0.4, '#8a5a34', [0, 0.5, 0], 7), big([0, 0.98, 0], [0.42, 0.44, 0.42], '#3f9a52'), ...Array.from({ length: 22 }, (_, i) => { const y = 1 - 2 * (i + 0.5) / 22, a = i * 2.4, q = Math.sqrt(1 - y * y); return o([Math.sin(a) * q * 0.41, 0.98 + y * 0.42, Math.cos(a) * q * 0.41], [0.065, 0.065, 0.065], '#ff9c2e'); })], N),
  foot1: () => mesh([rod([[0, 0, 0], [0, 1.2, 0], [0.12, 1.5, -0.12], [0.34, 1.42, -0.34]], 0.04, '#d4252b'), cyl(0.2, 0.24, 0.12, '#f2b52c', [0, 0.06, 0], 14), ...lantern(0.24, 0).map((g) => g.translate(0.34, 1.08, -0.34))], N),
  lamp: () => mesh(lantern(0.17, -0.18), plain),
  hat: () => mesh([cyl(0.012, 0.012, 0.3, '#8a5a34', [0, 0, 0], 5).rotateZ(-1.0).translate(0.02, 0, 0), ...lantern(0.085, 0, true).map((g) => g.translate(0.16, -0.02, 0))], plain),
  pip: () => mesh([cyl(0.016, 0.016, 0.42, '#8a5a34', [0, 0, 0], 5).rotateZ(-1.0).translate(0, 0, 0), ...lantern(0.13, 0, true).map((g) => g.translate(0.22, -0.02, 0))], plain),
  giant: () => mesh(front([...plum(0.52, '#ff8fae', 0.1).map((g) => g.translate(0, 0.1, 0.05)), ...both((q) => plum(0.38, '#ffb9cb', 0).map((g) => g.translate(0.55 * q, 0.02, 0))), ...both((q) => plum(0.26, '#ff8fae', 0).map((g) => g.translate(0.95 * q, -0.14, -0.05)))]), N),
  wonder: () => mesh([cyl(1.5, 1.6, 0.2, '#d4252b', [0, 0.1, 0], 32), donut(1.55, 0.06, '#f2b52c', [0, 0.2, 0], [Math.PI / 2, 0, 0], TAU, 40), rod([[0, 0, 0], [0.1, 1.1, 0], [-0.05, 2.2, 0], [0.1, 3.1, 0.1]], 0.2, '#6d4630'), ...[[1.5, 0.3, 1.2], [1.9, 2.3, 1.35], [2.3, 4.4, 1.2], [2.6, 1.2, 0.9], [2.9, 5.6, 0.8], [2.1, 3.4, 1.3]].map(([y, a, r]) => rod([[0, y - 0.5, 0], [Math.sin(a) * r * 0.6, y, Math.cos(a) * r * 0.6], [Math.sin(a) * r, y + 0.45, Math.cos(a) * r]], 0.09, '#6d4630', 8)), ...Array.from({ length: 74 }, (_, i) => { const y = 1 - 1.55 * (i + 0.5) / 74, a = i * 2.4, q = Math.sqrt(Math.max(0, 1 - y * y)); const w = 0.55 + 0.45 * ((i * 7) % 5) / 5; return ball([Math.sin(a) * q * 1.55 * w, 2.7 + y * 1.15 * (0.7 + 0.3 * w), Math.cos(a) * q * 1.55 * w], [0.3, 0.22, 0.3], ['#ff9dbb', '#ffb9cb', '#ff8fae'][i % 3], { seg: [8, 6] }); }), ...[[0.4, 1.5, 1.75], [1.17, 1.62, 1.2], [2.0, 1.45, 1.8], [-0.4, 1.4, 1.3], [-1.2, 1.4, 1.7], [0.79, 0.9, 1.0], [3.2, 1.3, 1.5]].flatMap(([a, r, y]) => [...lantern(0.25, 0).map((g) => g.translate(Math.sin(a) * r, y, Math.cos(a) * r)), cyl(0.012, 0.012, 0.6, '#f2b52c', [Math.sin(a) * r, y + 0.5, Math.cos(a) * r], 4)])], N),
};
// ---- Halloween: grinning pumpkins, a ghost that laughs, straw and leaves. Nothing with teeth, blood or bones.
const face3 = (r, z) => [...carve(r * 1.0, z - 0.03 * r, '#8a3d12', 1.22), ...carve(r, z, '#ffb03a', 1)];
const carve = (r, z, c, f) => [...both((s) => { const e = (f - 1) * 0.3; const t = shape([[-(0.17 + e) * r, -(0.12 + e * 0.6) * r], [(0.17 + e) * r, -(0.12 + e * 0.6) * r], [0, (0.2 + e * 1.1) * r]]); return thick(t, 0.05 * r, c, { z: 0, bevel: 0.01 }).translate(0.36 * s * r, 0.2 * r, z); }), (() => { const q = new THREE.Shape(); const w = 0.52 * (f > 1 ? 1.12 : 1), d = f > 1 ? 0.07 : 0; q.moveTo(-w * r, (-0.12 + d) * r); q.quadraticCurveTo(0, (-0.78 - d * 1.6) * r, w * r, (-0.12 + d) * r); q.quadraticCurveTo(0, (-0.36 + d) * r, -w * r, (-0.12 + d) * r); return thick(q, 0.05 * r, c, { z: 0, bevel: 0.01 }).translate(0, 0, z); })()];
const pumpkin = (r, { face = true, y = r * 0.8, stem = true } = {}) => [...Array.from({ length: 9 }, (_, i) => { const a = i * TAU / 9; return ball([Math.sin(a) * r * 0.42, 0, Math.cos(a) * r * 0.42], [r * 0.6, r * 0.8, r * 0.6], i % 2 ? '#ff8f2e' : '#f57f1f', { seg: [10, 8] }).translate(0, y, 0); }), ...(stem ? [rod([[0, y + r * 0.7, 0], [0, y + r * 0.95, 0], [r * 0.14, y + r * 1.12, 0]], r * 0.11, '#5f8a3a', 5)] : []), ...(face ? face3(r, r * 0.97).map((g) => g.rotateX(-0.08).rotateY(FRONT).translate(0, y, 0)) : [])];
const witch = (s, y) => [cyl(0.32 * s, 0.34 * s, 0.05 * s, '#5b3a94', [0, y, 0], 18), cyl(0.21 * s, 0.22 * s, 0.09 * s, '#ff8f2e', [0, y + 0.06 * s, 0], 14), cone(0.2 * s, 0.34 * s, '#6d47ad', [0, y + 0.26 * s, 0], 14), o([0.05 * s, y + 0.45 * s, 0], [0.07 * s, 0.05 * s, 0.05 * s], '#6d47ad')];
const hallo = {
  l0: () => bulb('#ff8a2a'), l1: () => bulb('#c58bff'), l2: () => bulb('#b9f25c'), cord: () => mesh([o([0, 0, 0], [0.035, 0.03, 0.035], '#5b3a94')], plain),
  hang: () => mesh(pumpkin(0.15, { y: -0.14 }), plain),
  top: () => mesh([...pumpkin(0.34), ...witch(0.95, 0.56)], N),
  hub: () => mesh([...Array.from({ length: 9 }, (_, i) => { const a = i * TAU / 9; return ball([Math.sin(a) * 0.2, 0, Math.cos(a) * 0.1], [0.34, 0.46, 0.2], i % 2 ? '#ff8f2e' : '#f57f1f', { seg: [10, 8] }); }), ...face3(0.55, 0.3)], N),
  post: () => mesh([rod([[0, 0, 0], [0.05, 0.5, 0], [-0.04, 1.0, 0], [0, 1.5, 0]], 0.055, '#6b4a3a'), o([0, 1.55, 0], [0.09, 0.09, 0.09], '#6d47ad')], N),
  foot0: () => mesh([...pumpkin(0.36), ...pumpkin(0.22).map((g) => g.translate(0.44, 0, 0.02)), ...pumpkin(0.2, { face: false }).map((g) => g.translate(-0.1, 0, 0.46))], N),
  foot1: () => mesh([...front([cyl(0.34, 0.42, 0.24, '#ffffff', [0, 0.16, 0], 14), big([0, 0.55, 0], [0.34, 0.5, 0.32], '#ffffff'), ...[-1, 0, 1].map((k) => o([k * 0.26, 0.09, 0.12], [0.13, 0.09, 0.2], '#ffffff')), ...both((s) => o([0.11 * s, 0.68, 0.28], [0.045, 0.065, 0.03], INK)), ...both((s) => o([0.2 * s, 0.56, 0.25], [0.05, 0.03, 0.02], '#ffb1c2')), o([0, 0.52, 0.31], [0.07, 0.06, 0.02], '#8e3b55'), ...both((s) => o([0.36 * s, 0.5, 0.1], [0.12, 0.07, 0.08], '#ffffff', [0, 0, 0.5 * s]))])], N),
  lamp: () => mesh(pumpkin(0.17, { y: -0.16 }), plain),
  hat: () => mesh(witch(0.56, 0.02), plain),
  pip: () => mesh(witch(0.85, 0.02), plain),
  giant: () => mesh(witch(2.3, 0.02), N),
  wonder: () => mesh([...pumpkin(1.65), ...witch(3.3, 2.62), ...pumpkin(0.5).map((g) => g.translate(1.9, 0, 0.3)), ...pumpkin(0.42).map((g) => g.translate(0.2, 0, 1.95)), ...pumpkin(0.34, { face: false }).map((g) => g.translate(1.6, 0, 1.2)), ...Array.from({ length: 9 }, (_, i) => cyl(0.05, 0.12, 1.1, i % 2 ? '#e8c25a' : '#d9ad44', [0, 0, 0], 6).rotateZ((i - 4) * 0.09).translate(-1.6 + (i - 4) * 0.05, 0.55, 1.3 + (i % 3) * 0.08))], N),
};
export const THEMES = { xmas, lny, hallo };
export const EXTRA = { xmas: {}, lny: {}, hallo: {} };
void at; void group;
