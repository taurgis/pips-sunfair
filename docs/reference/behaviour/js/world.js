// The land of the big park: six areas on an island, each with its own ground, its own wonder and its own roads.
import { N, at, rnd, RIDES } from './big-rules.js';
/** need: how many happy visitors open it. The wonder stands there from the start, half in the clouds. */
export const AREAS = [
  { id: 'wei', name: 'De wei', c: [33, 53], need: 0, look: 0 }, { id: 'plein', name: 'De bloementuin', c: [31, 33], need: 20, look: 1 }, { id: 'strand', name: 'Het strand', c: [54, 38], need: 60, look: 2 },
  { id: 'bos', name: 'Het bos', c: [9, 41], need: 120, look: 4 }, { id: 'canyon', name: 'De rode rotsen', c: [51, 12], need: 200, look: 5 }, { id: 'berg', name: 'De sneeuwberg', c: [13, 12], need: 300, look: 6 },
];
const wob = (x, y, s) => { const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b; const k = (t) => t * t * (3 - 2 * t); const r = (i, j) => rnd(i + 50, j + 50, s); return (r(a, b) * (1 - k(u)) + r(a + 1, b) * k(u)) * (1 - k(v)) + (r(a, b + 1) * (1 - k(u)) + r(a + 1, b + 1) * k(u)) * k(v) - 0.5; };
export const zone = new Uint8Array(N * N), land = new Uint8Array(N * N); // which area; which ground (3 is sea)
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
  let m = 1e9, z = 0; AREAS.forEach((a, i) => { const d = Math.hypot((x + 0.5 - a.c[0]) * 0.92, y + 0.5 - a.c[1]) + wob(x / 6, y / 6, i) * 7 - (i === 0 ? 2 : 0); if (d < m) { m = d; z = i; } }); zone[at(x, y)] = z;
  const cx = Math.max(0, Math.abs(x + 0.5 - 32) - 22), cy = Math.max(0, Math.abs(y + 0.5 - 32) - 22); const edge = 9.6 - Math.hypot(cx, cy) + wob(x / 4, y / 4, 20) * 1.8 - (z === 2 && x > 40 ? 2.6 : 0); land[at(x, y)] = edge < 0 ? 3 : z === 2 ? 2 : edge < 1 && z !== 6 ? 2 : AREAS[z].look;
}
// ---- roads ----
export const road = new Uint8Array(N * N);
const lay = (x0, y0, x1, y1) => { for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) { road[at(x, y)] = 1; if (land[at(x, y)] === 3) land[at(x, y)] = 2; } };
lay(31, 32, 33, 63); // the avenue from the gate
lay(27, 29, 37, 37); for (let y = 31; y < 36; y++) for (let x = 30; x < 35; x++) road[at(x, y)] = 0; // the square round the fountain
lay(18, 55, 46, 56); lay(18, 47, 19, 56); lay(45, 44, 46, 56); // meadow
lay(5, 33, 27, 34); lay(37, 33, 54, 34); lay(31, 14, 32, 29); // garden to the west, the east and the north
lay(12, 34, 13, 50); lay(12, 47, 19, 48); // forest
lay(53, 22, 54, 48); lay(46, 45, 54, 46); // beach
lay(32, 14, 54, 15); lay(53, 12, 54, 23); lay(43, 8, 44, 15); // red rocks
lay(12, 17, 32, 18); lay(12, 17, 13, 34); lay(20, 9, 21, 18); // snow mountain
export const GATES = [at(31, 63), at(32, 63), at(33, 63)];
// ---- what stands there: the wonders, and a wood of small things ----
export const WONDERS = [{ k: 'gate', x: 32.5, y: 62.6, z: 0, w: [29, 60, 36, 63] }, { k: 'fountain', x: 32.5, y: 33.5, z: 1, w: [31, 32, 34, 35] }, { k: 'lighthouse', x: 58, y: 27.5, z: 2, w: [56, 26, 60, 29] }, { k: 'bigtree', x: 5.5, y: 38, z: 3, w: [3, 36, 7, 40] }, { k: 'arch', x: 49.5, y: 10.5, z: 4, w: [46, 9, 53, 12] }, { k: 'mountain', x: 7.5, y: 8.5, z: 5, w: [1, 3, 14, 15] }];
/** The gentle giant of each area: asleep under the clouds, and a ride for everybody once the area is open. */
export const GIANTS = [null, { k: 'gelephant', x: 22, y: 26 }, { k: 'goctopus', x: 55, y: 30 }, { k: 'ggiraffe', x: 8, y: 42 }, { k: 'gturtle', x: 55, y: 16 }, { k: 'ggoat', x: 14, y: 13 }];
for (const g of GIANTS) if (g) for (let y = g.y; y < g.y + RIDES[g.k].h; y++) for (let x = g.x; x < g.x + RIDES[g.k].w; x++) if (land[at(x, y)] === 3) land[at(x, y)] = 2;
const KIN = [ // what grows where, with how often
  [['tree', 5], ['tulip', 6], ['bush', 3], ['tree2', 2], ['sun', 2], ['rock', 1]], [['pink', 6], ['tulip', 8], ['sun', 5], ['bush', 4]], [['palm', 6], ['parasol', 4], ['castle', 2], ['rock', 2]],
  [['pine', 8], ['tree2', 4], ['shroom', 4], ['tree', 4], ['bush', 3]], [['cactus', 5], ['redrock', 6]], [['snowpine', 8], ['snowrock', 3], ['snowman', 1.2]]]; const FULL = [0.13, 0.17, 0.12, 0.42, 0.12, 0.26];
/** Small things that are there from the start. They make way when something is built. */
export function wild() { const out = new Map(); const no = new Uint8Array(N * N); for (const w of WONDERS) for (let y = w.w[1]; y < w.w[3]; y++) for (let x = w.w[0]; x < w.w[2]; x++) no[at(x, y)] = 1; for (const g of GIANTS) if (g) for (let y = g.y; y < g.y + RIDES[g.k].h; y++) for (let x = g.x; x < g.x + RIDES[g.k].w; x++) no[at(x, y)] = 1;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = at(x, y); if (road[i] || no[i] || land[i] === 3) continue; const z = zone[i]; const thick = FULL[z] * (0.45 + 1.5 * Math.max(0, wob(x / 5, y / 5, 33) + 0.5)); if (rnd(x, y, 7) > thick) continue; const list = KIN[z]; let r = rnd(x, y, 8) * list.reduce((a, b) => a + b[1], 0); let k = list[0][0]; for (const [n, p] of list) { r -= p; if (r <= 0) { k = n; break; } } if (land[i] === 2 && z !== 2) k = r < -0.5 ? 'rock' : 'tulip'; out.set(i, { k, x: x + 0.5 + (rnd(x, y, 9) - 0.5) * 0.4, y: y + 0.5 + (rnd(x, y, 10) - 0.5) * 0.4, small: ['tulip', 'bush', 'rock', 'redrock', 'snowrock', 'castle', 'sun', 'shroom'].includes(k) }); } return out; }
