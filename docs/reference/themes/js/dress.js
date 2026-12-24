// Dresses the park. Everything goes on fixed points: a rim (a string from hook to hook), a top, a front, posts and feet. A new ride only has
// to say where those are; which theme it wears is no business of the ride.
import { N, RIDES, at, mid, rnd } from './big-rules.js';
import { DID } from './draw.js';
import { FALL, GLOW, SHOW, SPARKS, STRING, rowNo } from './themes.js';
import { zone } from './world.js';
const TAU = Math.PI * 2; const ring = (r, h, n, x = 0, y = 0) => ({ closed: true, pts: Array.from({ length: n }, (_, i) => [x + Math.sin(i * TAU / n) * r, h, y + Math.cos(i * TAU / n) * r]) });
/** The fixed points of the rides in the sketch. In the game the bake makes them, like the seats. Without a rim a ride gets posts at the corners of its lot. */
const HANG = {
  carousel: { rim: [ring(1.49, 1.6, 12)], top: [0, 2.5, 0], feet: true },
  wheel: { rim: [{ closed: true, flat: true, pts: Array.from({ length: 16 }, (_, i) => [Math.sin(i * TAU / 16) * 1.75, 2.25 + Math.cos(i * TAU / 16) * 1.75, -0.13]) }], front: [0.04, 2.25, 0.04], feet: true },
  station: { rim: [{ pts: [[-1.75, 1.4, 1.0], [-0.6, 1.4, 1.0], [0.6, 1.4, 1.0], [1.8, 1.4, 1.0], [1.8, 1.4, 0], [1.8, 1.4, -1.0]] }] },
  gate: { rim: [{ pts: [-1.75, -1.1, -0.4, 0.4, 1.1, 1.75].map((x) => [x, 2.12 - x * x * 0.17, 0.24]) }], tops: [[-2, 2.78, 0], [2, 2.78, 0]], front: [0, 2.2, 0.3] },
};
const STALL = { ice: ring(0.68, 0.94, 8), drink: ring(0.68, 0.94, 8), fries: ring(0.68, 0.94, 8), wc: { closed: true, pts: [[0.42, 0.98, 0.4], [0.42, 0.98, -0.4], [-0.42, 0.98, -0.4], [-0.42, 0.98, 0.4]] }, tent: ring(1.06, 0.84, 10) };
const CROWN = { tree: [1.6, 0.92, 0.6], tree2: [1.84, 0.74, 0.69], pink: [1.35, 0.72, 0.52], pine: [1.0, 0.62, 0.85], snowpine: [1.0, 0.62, 0.85] };
const HEAD = [0.6, 0.5, 0.52, 0.53, 0.5, 0.56], LEAF = new Set(['tree', 'tree2', 'pink', 'pine', 'bush', 'palm', 'fountain', 'bigtree']), PETAL = new Set(['sun', 'tulip', 'wheel']), WILD = new Set(['snowpine', 'snowrock', 'snowman', 'rock', 'redrock', 'cactus', 'castle', 'shroom', 'lighthouse', 'mountain', 'arch']);
export function createDress(D, S) {
  const state = { park: null, area: new Map(), ride: new Map() }; const tile = new Uint8Array(N * N); const T = ['', 'xmas', 'lny', 'hallo'];
  const real = (t) => (t && t !== 'plain' ? t : null); const ofRide = (r) => { const own = state.ride.get(r.id); if (own) return real(own); const [x, y] = mid(r); return real(state.area.get(zone[at(x | 0, y | 0)]) ?? state.park); };
  const here = (x, y) => T[tile[at(Math.min(N - 1, Math.max(0, x | 0)), Math.min(N - 1, Math.max(0, y | 0)))]] || null; const count = { pieces: 0 };
  const put = (t, k, x, h, y, f = 0, kind = 8) => { const q = D.sets[t]; if (!q || DID[t][k] === undefined) return; q.s.add(x, h, y, f, DID[t][k], kind); count.pieces++; if (q.casts[k] !== undefined) q.c.add(x, 0, y, 0, q.casts[k]); };
  const glow = (t, x, h, y, r, p, col = GLOW[t]) => D.sets[t]?.l.add(x, h, y, r, p * (t === 'lny' ? 0.75 : t === 'xmas' ? 0.72 : 1), col);
  /** A string from hook to hook that hangs through a little. */
  function string(t, line, ox, oy, sag = 0.07, small = false) { const s = STRING[t], P = line.pts, m = line.closed ? P.length : P.length - 1; let n = 0; for (let i = 0; i < m; i++) { const a = P[i], b = P[(i + 1) % P.length]; const L = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), c = Math.max(2, Math.round(L / s.step)); for (let j = 0; j < c; j++, n++) { const u = j / c, w = line.flat ? 0 : sag * Math.min(1, L) * 4 * u * (1 - u); const x = ox + a[0] + (b[0] - a[0]) * u, h = a[1] + (b[1] - a[1]) * u - w, y = oy + a[2] + (b[2] - a[2]) * u; put(t, s.cord, x, h, y, 0.06); if (s.each && n % s.each === 0) put(t, s.lights[(n / s.each) % s.lights.length], x, h - 0.05, y, 0.14); } if (i % (small ? 2 : s.every) === 0 && (!small || t !== 'xmas')) put(t, s.hang, ox + a[0], a[1] - 0.04, oy + a[2], 0.2); } }
  return { state, tile, count, sparks: () => SPARKS[state.park], show: () => SHOW[state.park], fall: () => FALL[state.park] ?? null,
    begin(map) { count.pieces = 0; for (const q of Object.values(D.sets)) { q.s.clear(); q.c.clear(); q.l.clear(); } const p = S.park; for (let i = 0; i < N * N; i++) tile[i] = Math.max(0, T.indexOf(real(state.area.get(zone[i]) ?? state.park) ?? ''));
      for (const r of p.rides) { const own = state.ride.get(r.id); if (!own) continue; const q = RIDES[r.k], v = Math.max(0, T.indexOf(real(own) ?? '')); for (let y = r.y - 1; y < r.y + q.h + 1; y++) for (let x = r.x - 1; x < r.x + q.w + 1; x++) if (x >= 0 && y >= 0 && x < N && y < N) tile[at(x, y)] = v; } for (let i = 0; i < N * N; i++) map[i * 4 + 3] = tile[i]; },
    row(k, x, y) { const t = here(x, y); if (!t || (WILD.has(k) && t !== 'xmas') || k === 'lighthouse') return 0; if (WILD.has(k)) return rowNo(t, 'L'); if (t === 'lny' && LEAF.has(k)) return k === 'tree2' || (k === 'bush' && (x * 7 | 0) % 2) ? rowNo(t, 'L') : 0; return rowNo(t, LEAF.has(k) ? (t === 'hallo' && rnd(x * 10 | 0, y * 10 | 0, 31) < 0.4 ? 'M' : 'L') : PETAL.has(k) ? 'P' : 'R'); },
    rail: (r) => ofRide(r), deckOf(r) { const t = ofRide(r); return r.k === 'pond' ? (t === 'xmas' ? rowNo(t, 'L') : 0) : this.rowOf(r); },
    rowOf(r) { const t = ofRide(r); return t && r.k !== 'pond' ? rowNo(t, PETAL.has(r.k) ? 'P' : 'R') : 0; },
    /** What grows there: a tree gets lights or lanterns, and flowers that would not be out make way for something small. */
    plant(w) { const t = here(w.x, w.y); if (!t) return w.k; const q = rnd(w.x * 10 | 0, w.y * 10 | 0, 77); const c = CROWN[w.k];
      if (c && t === 'xmas' && q < 0.75) { const n = 15; for (let i = 0; i < n; i++) { const u = 0.85 - 1.5 * (i + 0.5) / n, a = i * 2.4 + q * 9, s = w.k.includes('pine') ? 0.18 + 0.82 * (0.85 - u) / 1.6 : Math.sqrt(1 - u * u); const dx = Math.sin(a) * c[1] * s, dy = Math.cos(a) * c[1] * s * 0.9; if (dx + dy < -0.15) continue; put(t, ['l0', 'l1', 'l0', 'l2'][i % 4], w.x + dx, c[0] + u * c[2], w.y + dy, 0.12); } glow(t, w.x, 0.9, w.y, 1.7, 0.45); }
      if (c && t === 'lny' && !w.k.includes('pine')) { for (const [dx, dy, h] of [[0.62, 0.35, 0.95], [-0.1, 0.72, 1.0], [0.55, -0.45, 1.1]]) put(t, 'hang', w.x + dx, c[0] - c[2] * 0.75 + (h - 0.95), w.y + dy, 0.1); glow(t, w.x + 0.3, 0.5, w.y + 0.3, 1.5, 0.5); }
      if (t === 'xmas') { if (w.k === 'tulip') { if (q < 0.25) return 'snowman'; if (q < 0.4) put(t, 'foot1', w.x, 0, w.y); return null; } if (w.k === 'sun') { put(t, 'foot0', w.x, 0, w.y); glow(t, w.x, 0.6, w.y, 1.4, 0.5); return null; } if (w.k === 'rock') return 'snowrock'; }
      if (t === 'hallo') { if (w.k === 'tulip') { if (q < 0.5) { put(t, 'foot0', w.x, 0, w.y); glow(t, w.x + 0.3, 0.2, w.y + 0.3, 1.3, 0.7); } return null; } if (w.k === 'bush' && q < 0.4) { put(t, 'foot1', w.x, 0, w.y, 0, 0); glow(t, w.x, 0.4, w.y, 1.1, 0.4, 3); return null; } }
      if (t === 'lny' && w.k === 'sun') { put(t, 'foot0', w.x, 0, w.y); return null; } return w.k; },
    thing(k, x, y) { const t = here(x, y), r = STALL[k]; if (!t || !r) return; string(t, r, x, y, 0.06, true); glow(t, x + 0.4, 0.6, y + 0.4, 1.8, 0.6); },
    lamp(x, y) { const t = here(x, y); if (!t) return; put(t, 'lamp', x + 0.18, 0.86, y + 0.18, 0.2); glow(t, x + 0.2, 0.5, y + 0.2, 1.7, 0.7); },
    /** The great piece of a square, and the gate. True when it takes the place of what stood there. */
    wonder(w) { const t = here(w.x, w.y); if (!t) return false; if (w.k === 'fountain') { put(t, 'wonder', w.x, 0, w.y); for (const [a, b, h] of [[1.6, 1.6, 0.3], [0, 0, 2.6], [1.2, -0.6, 1.4], [-0.6, 1.2, 1.4]]) glow(t, w.x + a, h, w.y + b, h > 2 ? 3.6 : 3, t === 'xmas' ? (h > 1 ? 1.9 : 1.1) : 1); return true; } if (w.k === 'gate') { const g = HANG.gate; for (const l of g.rim) string(t, l, w.x, w.y, 0.12); for (const q of g.tops) put(t, 'top', w.x + q[0], q[1], w.y + q[2], 0.1); put(t, 'hub', w.x + g.front[0], g.front[1], w.y + g.front[2], 0.4); glow(t, w.x, 1.2, w.y + 1, 3.6, 0.8); } return false; },
    ride(r, k, x, y) { const t = ofRide(r); if (!t) return; const q = RIDES[r.k], g = HANG[k]; const w = q.w / 2 - 0.16, back = Math.min(q.cy, 1.9) - 0.16, front_ = Math.min(q.f - q.cy, 1.95);
      if (g) { for (const l of g.rim) string(t, l, x, y); if (g.top) put(t, 'top', x + g.top[0], g.top[1], y + g.top[2], 0.1); if (g.front) put(t, 'hub', x + g.front[0], g.front[1], y + g.front[2], 0.5); if (g.feet) { put(t, 'foot0', x + w - 0.1, 0, y - back + 0.1); put(t, 'foot1', x - w + 0.1, 0, y + front_ - 0.1, 0, 0); } }
      else if (r.k === 'gelephant') put(t, 'giant', x + 0.35, t === 'lny' ? 5.05 : 5.2, y + 0.95, 1.6); else if (!r.fixed) { const P = [[-w, 1.5, -back], [w, 1.5, -back], [w, 1.5, front_], [-w, 1.5, front_]]; for (const c of [P[3], P[0], P[1]]) put(t, 'post', x + c[0], 0, y + c[2], 0, 0); const Q = [P[3], P[0], P[1]]; const cut = Q.flatMap((a, i) => { const b = Q[i + 1]; return b ? [1, 0.67, 0.33].map((u) => [a[0] * u + b[0] * (1 - u), 1.5 - (u < 1 ? 0.14 : 0), a[2] * u + b[2] * (1 - u)]) : [a]; }); string(t, { pts: cut }, x, y, 0.09); put(t, 'foot0', x + w - 0.55, 0, y - back - 0.02); }
      if (r.k === 'coaster') { const tr = S.tracks.get(r.id); if (tr) for (let i = 0; i < tr.n; i += 2) { const a = tr.p[i], b = tr.p[(i + 1) % tr.n]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const s = (i / 2) % 2 ? 0.27 : -0.27; put(t, { xmas: ['l0', 'l1', 'l0', 'l2'], lny: ['l0'], hallo: ['l0', 'l1'] }[t][(i / 2) % (t === 'xmas' ? 4 : t === 'hallo' ? 2 : 1)], a[0] - (b[1] - a[1]) / L * s, tr.h[i] + 0.03, a[1] + (b[0] - a[0]) / L * s, 0.12); } }
      for (const [a, b] of [[w, front_], [w, -back], [-w, front_]]) glow(t, x + a * 0.8, 1, y + b * 0.8, 2.1, 0.75); glow(t, x, 1.6, y, 2.6, 0.5, t === 'hallo' ? 3 : undefined); },
    end() { for (const q of Object.values(D.sets)) { q.s.send(); q.c.send(); q.l.send(); } },
    live() { for (const q of Object.values(D.sets)) q.live.clear(); },
    /** Something on the head, or a small lantern in a paw: for about half of the visitors who walk where the theme is. */
    wears(v, w, view) { const t = here(w.x, w.y); if (!t || (v.n * 7) % 11 > 5 || v.n % 11 === 3) return; const q = D.sets[t]; if (!q) return; void view; const bob = w.pose < 4 ? 0.05 + (w.pose % 2 ? 0 : 0.045) : 0.05; if (t === 'lny') q.live.add(w.x + 0.13, 0.34, w.y - 0.05, 0.25, DID[t].hat, 9); else q.live.add(w.x, (HEAD[v.kind] + bob - 0.035) * 0.82, w.y, 0.12, DID[t].hat, 9); },
    pip(x, y) { const t = here(x, y), q = D.sets[t]; if (q) q.live.add(x + (t === 'lny' ? 0.42 : 0.02), t === 'lny' ? 0.5 : 1.06, y + (t === 'lny' ? 0.3 : 0.05), t === 'lny' ? 1.2 : 0.4, DID[t].pip, 8); },
    sent() { for (const q of Object.values(D.sets)) q.live.send(); } };
}
