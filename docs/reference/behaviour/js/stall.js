// The four places in front of a stall. Only one party at a time comes or goes there, so nobody has to squeeze past.
// A place is taken from the moment somebody sets out for it until that one has a way on: nobody is ever sent off onto a full path.
import { N, NEVER, spot } from './ways.js';
import { PACE, long, onWay } from './line.js';
export const FRONT = 4; // ticks between the path and a place
export function makeStall(s) {
  const mid = (tile) => [(tile % N) + 0.5, ((tile / N) | 0) + 0.5], c = mid(s.c), g = mid(s.f);
  const d = [g[0] - c[0], g[1] - c[1]], e = [-d[1], d[0]]; // away from the counter, and along it
  const at = (f, w) => [c[0] + d[0] * f + e[0] * w, c[1] + d[1] * f + e[1] * w];
  const spots = [[0.8, -0.34], [0.8, 0.34], [1.13, -0.34], [1.13, 0.34]].map(([f, w]) => at(f, w));
  const visits = [], moves = [], until = [0, 0, 0, 0];
  /** Up the middle, then to the side. */
  const path = (from, to) => { const u = (from[0] - c[0]) * e[0] + (from[1] - c[1]) * e[1], f = (to[0] - c[0]) * d[0] + (to[1] - c[1]) * d[1]; return [from, at(1.46, u), at(1.46, 0), at(f, 0), to]; };
  const quiet = (a, b) => moves.every((q) => q[1] <= a || q[0] >= b);
  return { spots, visits, quiet,
    /** Places for m who come at tick t, or null. */
    room(t, m) { if (!quiet(t, t + m + FRONT)) return null; const p = [0, 1, 2, 3].filter((o) => until[o] <= t).slice(0, m); return p.length < m ? null : p; },
    /** They set out: the places are theirs. Gives the visit; undo when they choose something else on the way. */
    book(p, t, cell) { const move = [t, t + p.length + FRONT]; moves.push(move); const at = p.map((o, j) => { until[o] = NEVER; const way = path(spot(cell), spots[o]); return { p: o, a: t + j, end: NEVER, way, len: long(way), off: null, n: 0 }; }); visits.push(...at); return { at, undo(now) { moves.splice(moves.indexOf(move), 1); for (const q of at) { until[q.p] = now; visits.splice(visits.indexOf(q), 1); } } }; },
    /** They have a way on, and are back on the path at tick a. */
    go(at, a, cell) { moves.push([a - FRONT, a + at.length]); at.forEach((q, j) => { q.end = a + j; until[q.p] = a + j; q.off = path(spot(cell), spots[q.p]).reverse(); q.n = long(q.off); }); },
    where(q, t, O) { if (t < q.a || t > q.end) return null; const s = q.n - (q.end - t) * PACE; return s > 0 ? onWay(q.off, s, O) : onWay(q.way, (t - q.a) * PACE, O); } };
}
