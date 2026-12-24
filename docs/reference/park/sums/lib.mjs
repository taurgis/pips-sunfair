import { plan, N, RIDES } from '../site/js/big-rules.js'; import { createPark, forPlan } from '../site/js/park.js'; import { groups } from '../site/js/crowd.js'; import { AREAS } from '../site/js/world.js';
export { plan, N, RIDES, createPark, forPlan, groups, AREAS };
export const FIX = { hungry: 'food', thirsty: 'drink', wc: 'wc', litter: 'bin', hot: 'tree', wet: 'tent' };
export const STAFF = new Set(['food', 'drink', 'wc']);
export const day = (p, o = {}) => { const r = plan(forPlan(p), { day: p.day, ...o }).end(); const bad = new Set(r.trouble.map((x) => x.g)).size; return { r, glad: r.guests.length - bad, of: r.guests.length }; };
export const staff = (p) => p.things.filter((t) => STAFF.has(t.k)).length;
/** The child helps the biggest balloon first. most: moves; bench: how many helpers there are. When none is left it moves the stall that serves fewest. */
export function help(p, o, most, bench = 1e9, no = new Set()) { let n = 0, moved = 0, d = day(p, o); while (n < most) { const g = groups(d.r).find((q) => FIX[q.k] && !no.has(q.k + '|' + (q.x >> 2) + '|' + (q.y >> 2))); if (!g || g.n < 2) break; const k = FIX[g.k]; const key = g.k + '|' + (g.x >> 2) + '|' + (g.y >> 2);
    let gone = null; if (STAFF.has(k) && staff(p) >= bench) { const use = p.things.map((t, i) => [t, d.r.spots[i].length]).filter(([t, u]) => STAFF.has(t.k) && u < g.n).sort((a, b) => a[1] - b[1])[0]; if (!use) { no.add(key); continue; } gone = use[0]; p.remove(gone.id); }
    const l = p.spotFor(g.x, g.y, k); if (!l) { no.add(key); if (gone) p.addThing(gone.k, gone); continue; } const t = p.addThing(k, l); const e = day(p, o); n++; const of = (z) => z.r.trouble.filter((x) => x.k === g.k).length; if (e.glad < d.glad || of(e) >= of(d)) { p.remove(t.id); if (gone) p.addThing(gone.k, gone); no.add(key); } else { d = e; if (gone) moved++; } }
  return { n, moved, d }; }
const KINDS = [['carousel', 'cups', 'train', 'wheel', 'turtle'], ['boat', 'pond', 'giraffe', 'octopus', 'frog'], ['carousel', 'wheel', 'boat', 'pond', 'octopus'], ['giraffe', 'frog', 'cups', 'turtle', 'train'], ['wheel', 'octopus', 'pond', 'boat', 'frog'], ['carousel', 'cups', 'giraffe', 'train', 'turtle']];
export const want = (j) => KINDS[(j / 5 | 0) % 6][j % 5]; export const H = (a) => { let h = Math.imul(a + 11, 2654435761); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
/** Puts one ride somewhere in an open area. */
export function ride(p, seed) { const open = AREAS.map((a, i) => i).filter((i) => p.open[i]); for (let i = 0; i < 12; i++) { const a = AREAS[open[Math.floor(H(seed * 31 + i) * open.length)]].c; const k = want(seed + (i / 4 | 0)); const l = p.find(RIDES[k].w, RIDES[k].h, a[0] + (H(seed * 7 + i) - 0.5) * 16, a[1] + (H(seed * 13 + i) - 0.5) * 14, 6); if (l) return p.addRide(k, l); } return null; }

/** Goes round again and again as long as it helps. */
export function solve(p, o, bench = 1e9, most = 120) { let n = 0, g = -1e9, h; for (let i = 0; i < 6 && n < most; i++) { h = help(p, o, most - n, bench); n += h.n; const q = h.d.glad * 1000 - h.d.r.trouble.length; if (q <= g) break; g = q; } return { n, d: h.d }; }
export const make = (seed, rides, open) => { const p = createPark(); for (let z = 1; z <= open; z++) p.unlock(z); p.day = seed + 2; let s = seed * 40 + 1; while (p.rides.length < rides) if (!ride(p, s++) && s > seed * 40 + 200) break; return p; };
export const pc = (a) => (a.reduce((x, y) => x + y, 0) / a.length * 100).toFixed(0);
