// A full park to measure with: a street, a ring in every area, rides and stalls beside the paths.
import { N, RIDES, at, rnd } from '../site/js/big-rules.js';
export function demo(nr = 24, guests = 400, stalls = 40, seed = 3) {
  const path = new Uint8Array(N * N); const line = (x, y, u, v, w = 1) => { for (let i = 0; i <= Math.max(Math.abs(u - x), Math.abs(v - y)); i++) for (let a = 0; a < w; a++) { const px = x + Math.sign(u - x) * i + (x === u ? a : 0), py = y + Math.sign(v - y) * i + (y === v ? a : 0); path[at(px, py)] = 1; } };
  line(31, 63, 31, 4, 2); for (const y of [8, 22, 36, 50]) line(4, y, 59, y, 1); for (const x of [4, 18, 45, 59]) line(x, 8, x, 50, 1);
  const used = Uint8Array.from(path); const rides = [], things = []; const kinds = Object.keys(RIDES);
  const fit = (x, y, w, h) => { if (x < 0 || y < 0 || x + w > N || y + h > N) return false; for (let v = y; v < y + h; v++) for (let u = x; u < x + w; u++) if (used[at(u, v)]) return false; return true; };
  let s = seed; const R = (n) => Math.floor(rnd(s++, 9) * n);
  for (let z = 0; rides.length < nr && z < 20000; z++) { const k = kinds[rides.length % kinds.length], q = RIDES[k]; const x = R(N), y = R(N); const g = at(x + (q.w >> 1), y + q.h), o = at(x, y + q.h); if (y + q.h < N && x + q.w < N && path[g] && path[o] && fit(x, y, q.w, q.h)) { for (let v = y; v < y + q.h; v++) for (let u = x; u < x + q.w; u++) used[at(u, v)] = 1; rides.push({ id: rides.length + 1, k, x, y, gate: g, out: o }); } }
  const T = ['food', 'drink', 'wc', 'bin', 'bin', 'tree']; for (let z = 0; things.length < stalls && z < 20000; z++) { const x = R(N), y = R(N - 1); const g = at(x, y + 1); if (!used[at(x, y)] && path[g]) { used[at(x, y)] = 1; things.push({ k: T[things.length % T.length], c: at(x, y), gate: g }); } }
  return { path, rides, things, gates: [at(31, 63), at(32, 63)], guests };
}
