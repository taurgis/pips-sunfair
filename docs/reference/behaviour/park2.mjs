// Made-up parks on the island of the big park, with a strip of path in front of every ride.
import { N, NEVER } from './js/ways.js'; import { createPark } from './js/park.js'; import { AREAS } from './js/world.js'; import { RIDES as OLD } from './js/big-rules.js'; import { plan } from './js/day.js'; import { groups as G } from './js/crowd.js';
export const RIDES = OLD; export { N, plan, NEVER };
export const FIX = { hungry: 'food', thirsty: 'drink', wc: 'wc', litter: 'bin', hot: 'tree', wet: 'tent', bored: null };
const KINDS = [['carousel', 'cups', 'train', 'wheel', 'turtle'], ['boat', 'pond', 'giraffe', 'octopus', 'frog'], ['carousel', 'wheel', 'boat', 'pond', 'octopus'], ['giraffe', 'frog', 'cups', 'turtle', 'train'], ['wheel', 'octopus', 'pond', 'boat', 'frog'], ['carousel', 'cups', 'giraffe', 'train', 'turtle']];
export const H = (a) => { let h = Math.imul(a + 11, 2654435761); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
const at = (x, y) => y * N + x;
export function build(p, k, px, py, opens = 0) { const q = RIDES[k], l = p.find(q.w, q.h + 1, px, py, 7); if (!l) return null; const was = p.path.slice(); const strip = Array.from({ length: q.w }, (_, i) => at(l.x + i, l.y + q.h)); const r = p.addRide(k, { ...l, way: l.way }, { opens }); p.pave(strip); const left = l.gate % N < l.x + q.w / 2; r.gate = strip[left ? 0 : q.w - 1]; r.out = strip[left ? q.w - 1 : 0]; p.when ??= new Int32Array(N * N); for (let i = 0; i < N * N; i++) if (p.path[i] && !was[i]) p.when[i] = opens; return r; }
export function ride(p, seed, opens = 0) { const open = AREAS.map((a, i) => i).filter((i) => p.open[i]); for (let i = 0; i < 12; i++) { const a = AREAS[open[Math.floor(H(seed * 31 + i) * open.length)]].c; const s = seed + (i / 4 | 0); const k = KINDS[(s / 5 | 0) % 6][s % 5]; const r = build(p, k, a[0] + (H(seed * 7 + i) - 0.5) * 16, a[1] + (H(seed * 13 + i) - 0.5) * 14, opens); if (r) return r; } return null; }
export const make = (seed, rides, open) => { const p = createPark(); for (let z = 1; z <= open; z++) { p.open[z] = true; p.retrack(); } p.day = seed + 2; let s = seed * 40 + 1; while (p.rides.length < rides) if (!ride(p, s++) && s > seed * 40 + 200) break; p.guests = Math.min(420, 8 + p.rides.length * 17); return p; };
const SHADY = new Set(['tree', 'tree2', 'pine', 'pink', 'palm', 'snowpine', 'parasol']);
export const view = (p) => { const opens = new Int32Array(N * N).fill(NEVER), closes = new Int32Array(N * N).fill(NEVER); for (let i = 0; i < N * N; i++) if (p.path[i]) opens[i] = p.when?.[i] ?? 0; for (const [i, t] of p.shut ?? []) closes[i] = t;
  const sights = p.rides.filter((r) => !r.opens).map((r) => at((r.gate + r.out >> 1) % N, (r.gate / N) | 0)); return { opens, closes, rides: p.rides.map((r) => ({ ...RIDES[r.k], ...r })), things: p.things.map((t) => ({ ...t })), trees: p.grows().filter((w) => SHADY.has(w.k)).map((w) => w.i), gates: p.gates, guests: p.guests, sights, bench: 0 }; };
export const run = (p, o = {}) => plan(view(p), { day: p.day, ...o }).end();
export const body = (r) => r.guests.reduce((a, v) => a + v.m, 0);
export const glad = (r) => 1 - new Set(r.missed.map((x) => x.g + '.' + x.i)).size / body(r);
export const groups = (r) => G({ trouble: r.missed });
/** A patient player: puts the right thing by the biggest balloon, tries a few places round it, and keeps it when it helps. */
export function solve(p, o, most) { let r = run(p, o), n = 0, runs = 1; let no = new Set(); const key = (q) => q.k + (q.x >> 2) + '|' + (q.y >> 2), c = (z, k) => z.missed.reduce((a, x) => a + (x.k === k), 0);
  while (n < most && runs < most * 5) { const g = groups(r).filter((q) => FIX[q.k] && q.n > 1 && !no.has(key(q))).sort((a, b) => b.n - a.n)[0]; if (!g) break; let ok = false;
    for (const [dx, dy] of [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5]]) { const l = p.spotFor(g.x + dx, g.y + dy, FIX[g.k]); if (!l) continue; const t = p.addThing(FIX[g.k], l), e = run(p, o); runs++; if (glad(e) >= glad(r) - 0.004 && c(e, g.k) < c(r, g.k)) { r = e; n++; ok = true; break; } p.remove(t.id); }
    if (ok) no = new Set(); else no.add(key(g)); }
  p.guests = Math.min(420, 8 + p.rides.length * 17); return { r, n, runs }; }
export const PARKS = [[3, 0], [8, 1], [16, 2], [26, 4]];
