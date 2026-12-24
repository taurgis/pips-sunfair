// Visitors, rides and stalls, built with the kit of the earlier Pip sketches. They stand on y = 0 and look at +z.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createOutlineMaterial } from './lib/materials.js';
import { tube } from './lib/animal-geo.js';
import { INK, ball, both, box, cyl, dark, light, mesh, paintFlat, thin, thick } from './kit.js';
import { balloon } from './icons.js';

export const group = (...p) => { const g = new THREE.Group(); g.add(...p); return g; };
export const at = (m, x, y, z, ry = 0, s = 1) => { m.position.set(x, y, z); m.rotation.y = ry; m.scale.setScalar(s); return m; };
export const cone = (r, h, c, p = [0, 0, 0], n = 24, open = false) => paintFlat(new THREE.ConeGeometry(r, h, n, 1, open).translate(...p), c);
export const donut = (R, r, c, p = [0, 0, 0], rot = [0, 0, 0], arc = Math.PI * 2, n = 40) => paintFlat(new THREE.TorusGeometry(R, r, 8, n, arc).rotateX(rot[0]).rotateY(rot[1]).rotateZ(rot[2]).translate(...p), c);
/** A roof or cloth in stripes. */
export const striped = (r, h, y, a, b, n = 16) => Array.from({ length: n }, (_, i) => paintFlat(new THREE.ConeGeometry(r, h, 2, 1, true, i / n * Math.PI * 2, Math.PI * 2 / n).translate(0, y, 0), i % 2 ? a : b));
const S = [9, 6]; const o = (c, r, col, rot) => ball(c, r, col, { seg: S, ...(rot ? { rot } : {}) });
const look = (y, z, x = 0.075, r = 0.032) => both((s) => o([x * s, y, z], [r, r * 1.2, r * 0.6], INK));
const feet = () => [];
const cap = (c, y) => [o([0, y, 0], [0.15, 0.06, 0.15], c)];
export const KIND = {
  konijn: () => [o([0, 0.23, 0], [0.17, 0.2, 0.15], '#ffd9e4'), o([0, 0.47, 0.02], [0.17, 0.15, 0.15], '#ffe6ee'), ...both((s) => [o([0.08 * s, 0.7, -0.03], [0.045, 0.16, 0.035], '#ffd9e4', [0, 0, -0.16 * s])]), ...look(0.49, 0.15), o([0, 0.45, 0.17], [0.025, 0.02, 0.02], '#ff7a9d'), o([0, 0.2, -0.16], [0.06, 0.06, 0.05], '#ffffff'), ...feet('#ffffff')],
  egel: () => [o([0, 0.25, -0.04], [0.21, 0.23, 0.19], '#8f5a34'), o([0, 0.23, 0.08], [0.15, 0.19, 0.13], '#ffe6c4'), o([0, 0.41, 0.09], [0.14, 0.12, 0.12], '#ffe6c4'), ...[-2, -1, 0, 1, 2].flatMap((k) => [0, 1].map((j) => o([k * 0.075, 0.44 - Math.abs(k) * 0.045 - j * 0.13, -0.09 - j * 0.09], [0.04, 0.09, 0.04], '#6f4122', [-0.7, 0, -k * 0.25]))), ...look(0.44, 0.19), o([0, 0.4, 0.22], [0.035, 0.03, 0.035], INK), ...feet('#c98d5e')],
  pinguin: () => [o([0, 0.28, 0], [0.18, 0.27, 0.16], '#3d5a80'), o([0, 0.24, 0.06], [0.13, 0.2, 0.12], '#ffffff'), o([0, 0.46, 0.08], [0.11, 0.08, 0.08], '#ffffff'), ...both((s) => o([0.18 * s, 0.27, 0], [0.035, 0.13, 0.07], '#2f4767', [0, 0, 0.25 * s])), ...look(0.48, 0.15, 0.06), o([0, 0.43, 0.18], [0.04, 0.03, 0.05], '#ffb02e'), ...feet('#ffb02e')],
  muis: () => [o([0, 0.21, 0], [0.15, 0.18, 0.14], '#b9c2d6'), o([0, 0.41, 0.03], [0.14, 0.13, 0.14], '#c8d0e2'), ...both((s) => o([0.13 * s, 0.54, -0.02], [0.1, 0.1, 0.03], '#ffc3d0')), ...look(0.43, 0.15, 0.06), o([0, 0.39, 0.18], [0.025, 0.02, 0.02], '#ff7a9d'), ...feet('#ffc3d0', 0.07)],
  mol: () => [o([0, 0.27, 0], [0.19, 0.26, 0.17], '#6a6fc0'), o([0, 0.2, 0.07], [0.13, 0.15, 0.12], '#a9adf0'), ...look(0.42, 0.14, 0.07, 0.026), o([0, 0.37, 0.19], [0.05, 0.04, 0.045], '#ff7f9c'), ...both((s) => o([0.19 * s, 0.2, 0.09], [0.07, 0.055, 0.04], '#ffb1c2')), ...feet('#ffb1c2')],
  eend: () => [o([0, 0.21, -0.02], [0.17, 0.17, 0.2], '#ffd84d'), o([0, 0.44, 0.04], [0.14, 0.13, 0.13], '#ffe06b'), o([0, 0.27, -0.22], [0.06, 0.07, 0.07], '#ffd84d', [0.6, 0, 0]), ...look(0.47, 0.15, 0.06), o([0, 0.41, 0.19], [0.07, 0.025, 0.06], '#ff8f2e'), ...both((s) => o([0.17 * s, 0.22, -0.02], [0.035, 0.09, 0.12], '#ffc928')), ...feet('#ff8f2e', 0.08)],
};
export const KINDS = Object.keys(KIND);
const HAT = ['#ff6a55', '#3d8bf2', '#5fb07a', '#b06be0'];
const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }); const ink = createOutlineMaterial({ thickness: 0.013 });
const flat = (list) => mergeGeometries(list.map((g) => { const c = g.index ? g.toNonIndexed() : g; c.deleteAttribute('uv'); return c; }), false);
/** All visitors of the park: one drawing per kind of animal, whatever their number. */
export function crowd(max = 26) {
  const g = new THREE.Group(); const D = new THREE.Object3D(); D.rotation.order = 'YXZ'; const set = {}; const make = (geo, n) => { const m = new THREE.InstancedMesh(geo, skin, n); m.castShadow = true; m.frustumCulled = false; const l = new THREE.InstancedMesh(geo, ink, n); l.instanceMatrix = m.instanceMatrix; l.frustumCulled = false; g.add(m, l); return { m, l, n: 0 }; };
  for (const k of KINDS) set[k] = make(flat(KIND[k]()), max);
  set.ijs = make(flat([cone(0.05, 0.13, '#f0b566', [0, 0, 0], 8).rotateX(Math.PI), o([0, 0.09, 0], [0.065, 0.065, 0.065], '#ff9dbb')]), max);
  set.prop = make(flat([o([0, 0.06, 0], [0.09, 0.065, 0.08], '#ffffff'), o([0.05, 0.08, 0.03], [0.05, 0.05, 0.05], '#e3ecf2'), o([-0.04, 0.05, 0.05], [0.05, 0.04, 0.05], '#ffe9a8')]), max);
  const put = (k, x, y, z, ry = 0, s = 1, rx = 0, rz = 0, sy = 1) => { const q = set[k]; if (q.n >= max) return; D.position.set(x, y, z); D.rotation.set(rx, ry, rz); D.scale.set(s, s * sy, s); D.updateMatrix(); q.m.setMatrixAt(q.n++, D.matrix); };
  return { group: g, begin() { for (const q of Object.values(set)) q.n = 0; }, put, end() { for (const q of Object.values(set)) { q.m.count = q.l.count = q.n; q.m.instanceMatrix.needsUpdate = true; } } };
}
const maps = {}; const texture = (k) => { if (maps[k]) return maps[k]; const t = new THREE.Texture(); t.colorSpace = THREE.SRGBColorSpace; const i = new Image(); i.onload = () => { t.image = i; t.needsUpdate = true; }; i.src = balloon(k); return (maps[k] = t); };
/** Balloons with a wish above somebody's head. */
export function wishes() { const g = new THREE.Group(); let n = 0; return { group: g, begin() { n = 0; }, put(k, x, y, z, s = 0.62) { let m = g.children[n]; if (!m) { m = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false })); m.center.set(0.5, 0); m.renderOrder = 20; g.add(m); } n++; const map = texture(k); if (m.material.map !== map) { m.material.map = map; m.material.needsUpdate = true; } m.position.set(x, y, z); m.scale.set(s * 0.89, s, 1); m.visible = s > 0.02; }, end() { for (let i = n; i < g.children.length; i++) g.children[i].visible = false; } }; }

// ---- things to put down ----------------------------------------------------------------------------------------
const hut = (roof, wall = '#fff3dc') => [box(0.72, 0.5, 0.56, 0.06, wall, [0, 0.27, -0.02]), box(0.84, 0.08, 0.68, 0.03, '#c78d5c', [0, 0.5, 0.04]), ...striped(0.62, 0.36, 1.0, roof, '#ffffff', 12), ...both((s) => cyl(0.03, 0.03, 0.42, '#c78d5c', [0.33 * s, 0.72, 0.24], 8))];
export const THING = {
  bin: () => mesh([o([0, 0.27, 0], [0.24, 0.28, 0.22], '#6cc35a'), donut(0.12, 0.035, '#3f8f47', [0, 0.36, 0.19], [0.15, 0, 0]), o([0, 0.36, 0.17], [0.1, 0.09, 0.05], INK), ...both((s) => o([0.1 * s, 0.56, 0.1], [0.06, 0.07, 0.05], '#ffffff')), ...both((s) => o([0.1 * s, 0.57, 0.145], [0.028, 0.035, 0.02], INK)), ...feet('#3f8f47', 0.13)], thin),
  tree: () => mesh([cyl(0.09, 0.14, 1.0, '#a8744d', [0, 0.5, 0], 10), ball([0, 1.6, 0], [0.92, 0.6, 0.82], '#6cc35a', { seg: [16, 11] }), ball([-0.45, 1.4, 0.3], [0.5, 0.38, 0.45], '#5fb552', { seg: S }), ball([0.5, 1.45, 0.25], [0.45, 0.36, 0.4], '#7acb66', { seg: S }), ...[[0.3, 1.95, 0.45], [-0.3, 1.8, 0.62], [0.62, 1.55, 0.55], [-0.7, 1.55, 0.4]].map((p) => o(p, [0.07, 0.07, 0.07], '#ff6a55'))], thin),
  tent: () => mesh([cyl(0.05, 0.05, 1.2, '#c78d5c', [0, 0.6, 0], 8), ...striped(1.5, 0.55, 1.4, '#5fb7e8', '#ffffff', 16), o([0, 1.72, 0], [0.09, 0.09, 0.09], '#ffd23e')], thin),
  ice: () => group(mesh(hut('#ff9dbb'), thin), at(mesh([cone(0.13, 0.3, '#f0b566', [0, 0.13, 0], 10).rotateX(Math.PI).translate(0, 0.3, 0), o([0, 0.36, 0], [0.17, 0.16, 0.17], '#ffffff')], thin), 0, 1.12, 0)),
  drink: () => group(mesh(hut('#5fc4ee'), thin), at(mesh([cyl(0.15, 0.11, 0.3, '#5fc4ee', [0, 0.15, 0], 14), cyl(0.17, 0.17, 0.04, '#ffffff', [0, 0.31, 0], 14), cyl(0.02, 0.02, 0.26, '#ff6a55', [0.05, 0.42, 0], 6)], thin), 0, 1.12, 0)),
  wc: () => mesh([box(0.6, 0.86, 0.56, 0.06, '#f3d9a8', [0, 0.45, 0]), box(0.36, 0.62, 0.04, 0.02, '#c78d5c', [0, 0.36, 0.29]), ...both((s) => o([0.045 * s, 0.52, 0.32], [0.06, 0.06, 0.02], '#ff7d8f')), o([0, 0.46, 0.32], [0.05, 0.06, 0.02], '#ff7d8f'), box(0.76, 0.1, 0.72, 0.04, '#7fb8a4', [0, 0.92, 0])], thin),
  fries: () => group(mesh(hut('#ff6a55'), thin), at(mesh([box(0.26, 0.24, 0.16, 0.03, '#ff6a55', [0, 0.12, 0]), ...[-2, -1, 0, 1, 2].map((k) => box(0.04, 0.24, 0.04, 0.01, '#ffd23e', [k * 0.05, 0.3 + (k % 2) * 0.03, 0]))], thin), 0, 1.12, 0)),
  bench: () => mesh([box(0.86, 0.07, 0.3, 0.03, '#c78d5c', [0, 0.3, 0.02]), box(0.86, 0.2, 0.06, 0.03, '#d9a373', [0, 0.52, -0.14]), ...both((s) => box(0.07, 0.3, 0.26, 0.02, '#5b7a8c', [0.33 * s, 0.15, 0])), cyl(0.03, 0.03, 1.3, '#c78d5c', [0.5, 0.65, -0.2], 8), ...striped(0.62, 0.26, 1.35, '#ffd23e', '#ffffff', 10).map((q) => q.translate(0.5, 0, -0.2))], thin),
};
// ---- rides. Every ride has seats: place(seat, turn) says where somebody sits. ----------------------------------------
const turnY = (x, z, a) => [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)];
export function carousel() {
  const disc = mesh([cyl(0.95, 1.0, 0.12, '#ffe9b8', [0, 0.1, 0], 36), donut(0.95, 0.04, '#ff6a55', [0, 0.16, 0], [Math.PI / 2, 0, 0]), cyl(0.16, 0.2, 1.3, '#fff3dc', [0, 0.75, 0], 16), ...striped(1.12, 0.6, 1.62, '#ff8f7d', '#fff8ea', 16), o([0, 1.98, 0], [0.1, 0.1, 0.1], '#ffd23e'), ...[0, 1, 2, 3].flatMap((i) => { const a = i * Math.PI / 2; const [x, z] = [Math.sin(a) * 0.7, Math.cos(a) * 0.7]; return [cyl(0.02, 0.02, 1.2, '#ffd23e', [x, 0.75, z], 6), o([x, 0.34, z], [0.15, 0.12, 0.15], ['#5fc4ee', '#8bd3a0', '#c79bf0', '#ffb1c2'][i])]; })], thin);
  return { group: group(disc), size: 1, turn(p, on) { disc.rotation.y = p * Math.PI * 4; }, seat(i, p) { const a = i * Math.PI / 2 + p * Math.PI * 4; return [Math.sin(a) * 0.7, 0.42 + Math.sin(p * Math.PI * 12 + i * 1.6) * 0.06 * (p > 0 && p < 1), Math.cos(a) * 0.7, a + Math.PI / 2]; } };
}
export function wheel() {
  const R = 1.02, Y = 1.32; const hub = mesh([o([0, 0, 0.02], [0.38, 0.38, 0.12], '#8a5a34'), donut(R, 0.035, '#e0a92c', [0, 0, 0]), ...Array.from({ length: 12 }, (_, i) => { const a = i / 12 * Math.PI * 2; return ball([Math.sin(a) * 0.62, Math.cos(a) * 0.62, 0], [0.13, 0.32, 0.05], i % 2 ? '#ffd23e' : '#ffc21f', { seg: S, rot: [0, 0, -a] }); })], thin); hub.position.y = Y;
  const legs = mesh([...both((s) => tube({ path: [[0.62 * s, 0, -0.2], [0.3 * s, 0.7, -0.2], [0, Y, -0.16]], steps: 6, ring: 8, radius: () => 0.055, color: (t, th, c) => c.set('#5fa84c') })), o([-0.5, 0.3, -0.1], [0.24, 0.09, 0.12], '#6cc35a', [0, 0, 0.5])], thin);
  const cups = Array.from({ length: 6 }, (_, i) => mesh([cyl(0.2, 0.13, 0.17, ['#ff8f7d', '#5fc4ee', '#8bd3a0', '#c79bf0', '#ffb1c2', '#ff9c3a'][i], [0, -0.02, 0], 14), donut(0.2, 0.025, '#fff8ea', [0, 0.07, 0], [Math.PI / 2, 0, 0], Math.PI * 2, 16)], thin)); const g = group(hub, legs, ...cups);
  const pos = (i, p) => { const a = -i / 6 * Math.PI * 2 + Math.PI + p * Math.PI * 4; return [Math.sin(a) * R, Y + Math.cos(a) * R, 0.14]; };
  return { group: g, size: 1.4, turn(p) { hub.rotation.z = -p * Math.PI * 4; cups.forEach((c, i) => c.position.set(...pos(i, p))); }, seat(i, p) { const [x, y, z] = pos(i, p); return [x, y - 0.04, z, 0]; } };
}
export function swing() {
  const boat = mesh([ball([0, 0, 0], [0.72, 0.3, 0.34], '#c08a55', { seg: [14, 8], shape: (v) => { if (v.y > 0.1) v.y = 0.1; v.y += v.x * v.x * 0.35; } }), ...[-1, 0, 1].map((k) => box(0.05, 0.07, 0.5, 0.02, '#8a5a34', [k * 0.3, 0.12, 0])), ...both((s) => cyl(0.025, 0.025, 1.0, '#ffd23e', [0.36 * s, 0.6, 0], 6).rotateZ(0))], thin); boat.position.y = -1.0; const arm = group(boat); arm.position.y = 1.4;
  const frame = mesh([...both((s) => both((q) => tube({ path: [[0.7 * s, 0, 0.42 * q], [0.35 * s, 0.75, 0.42 * q], [0, 1.42, 0.42 * q]], steps: 6, ring: 8, radius: () => 0.05, color: (t, th, c) => c.set('#ff8f7d') }))), cyl(0.05, 0.05, 0.95, '#ff8f7d', [0, 0, 0], 8).rotateX(Math.PI / 2).translate(0, 1.42, 0)], thin);
  const ang = (p) => (p <= 0 || p >= 1 ? 0 : Math.sin(p * Math.PI * 6) * 0.75 * Math.sin(p * Math.PI) ** 0.6);
  return { group: group(frame, arm), size: 1, turn(p) { arm.rotation.z = ang(p); }, seat(i, p) { const a = ang(p); const x = -0.42 + i * 0.28; const y = -1.0 + 0.08 + x * x * 0.4; return [x * Math.cos(a) - y * Math.sin(a), 1.4 + x * Math.sin(a) + y * Math.cos(a), 0, i < 2 ? 0.5 : -0.5]; } };
}
/** A small roller coaster: three cars, two rounds. */
export function train() {
  const P = (t) => { const a = t * Math.PI * 2; return new THREE.Vector3(Math.sin(a) * 1.18, 0.86 + Math.cos(a * 2 + 0.5) * 0.36 + Math.cos(a) * -0.18, Math.cos(a) * 0.68); }; const pts = Array.from({ length: 49 }, (_, i) => P(i / 48).toArray());
  const rail = (k) => tube({ path: pts.map(([x, y, z]) => [x * (1 + k), y, z * (1 + k * 1.7)]), steps: 96, ring: 6, radius: () => 0.032, color: (t, th, c) => c.set('#ff6a55') });
  const track = mesh([rail(0.055), rail(-0.055), ...Array.from({ length: 30 }, (_, i) => { const p = P(i / 30); return box(0.17, 0.025, 0.05, 0.01, '#fff3dc', [0, 0, 0]).rotateY(-i / 30 * Math.PI * 2).translate(p.x, p.y - 0.02, p.z); }), ...Array.from({ length: 10 }, (_, i) => { const p = P((i + 0.5) / 10); return cyl(0.03, 0.04, p.y - 0.03, '#c78d5c', [p.x, (p.y - 0.03) / 2, p.z], 7); })], thin);
  const cars = [0, 1, 2].map((i) => mesh([box(0.3, 0.2, 0.36, 0.08, ['#5fc4ee', '#ffd23e', '#8bd3a0'][i], [0, 0.1, 0]), ...(i ? [] : [o([0, 0.13, 0.2], [0.1, 0.08, 0.07], '#fff8ea')])], thin)); const g = group(track, ...cars); const where = (i, p) => (((p * 2 - i * 0.075) % 1) + 1) % 1;
  return { group: g, size: 1.4, turn(p) { cars.forEach((c, i) => { const q = where(i, p); const a = P(q), n = P((q + 0.01) % 1); c.position.copy(a); c.rotation.set(0, 0, 0); c.rotation.order = 'YXZ'; c.rotation.y = Math.atan2(n.x - a.x, n.z - a.z); c.rotation.x = -Math.atan2(n.y - a.y, Math.hypot(n.x - a.x, n.z - a.z)); }); }, seat(i, p) { const q = where(i, p); const a = P(q), n = P((q + 0.01) % 1); return [a.x, a.y + 0.12, a.z, Math.atan2(n.x - a.x, n.z - a.z)]; } };
}
export const RIDE = { carousel, wheel, swing, coaster: train };
export function coaster() {
  const P = (t) => { const a = t * Math.PI * 2; return new THREE.Vector3(Math.sin(a) * 0.62, 0.62 + Math.cos(a * 2 + 0.6) * 0.42, Math.cos(a) * 0.36); }; const pts = Array.from({ length: 33 }, (_, i) => P(i / 32).toArray());
  const track = mesh([tube({ path: pts, steps: 60, ring: 8, radius: () => 0.05, color: (t, th, c) => c.set(Math.sin(t * 200) > 0 ? '#ff6a55' : '#fff3dc') }), ...[0.06, 0.2, 0.36, 0.5, 0.64, 0.78, 0.92].map((t) => { const p = P(t); return cyl(0.03, 0.03, p.y, '#5fa84c', [p.x, p.y / 2, p.z], 6); })], thin);
  const car = mesh([o([0, 0.1, 0], [0.14, 0.11, 0.2], '#5fc4ee'), o([0, 0.15, 0.17], [0.08, 0.07, 0.07], '#ffd23e')], thin); const g = group(track, car);
  return { group: g, tick(t) { const q = (t * 0.22) % 1; const p = P(q), n = P(q + 0.02); car.position.copy(p); car.lookAt(g.localToWorld(n.clone())); } };
}
export function swanBoat() { const pond = mesh([cyl(0.78, 0.82, 0.1, '#cfd6c4', [0, 0.05, 0], 28), cyl(0.7, 0.7, 0.03, '#6fd0f0', [0, 0.11, 0], 28)], thin); const s = mesh([o([0, 0.12, 0], [0.2, 0.14, 0.28], '#ffffff'), tube({ path: [[0, 0.16, 0.2], [0, 0.4, 0.3], [0, 0.52, 0.2], [0, 0.46, 0.34]], steps: 10, ring: 7, radius: (t) => 0.06 - t * 0.012, color: (t, th, c) => c.set(t > 0.9 ? '#ff9c3a' : '#ffffff') }), ...both((k) => o([0.045 * k, 0.53, 0.26], [0.015, 0.02, 0.015], INK))], thin); return { group: group(pond, s), tick(t) { const a = t * 0.5; s.position.set(Math.sin(a) * 0.36, 0.1 + Math.sin(t * 1.7) * 0.015, Math.cos(a) * 0.36); s.rotation.y = a + Math.PI / 2; } }; }
export { INK, both, box, cyl, dark, light, mesh, o as nub, paintFlat, thin, thick, tube };
