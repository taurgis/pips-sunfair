// Where a body is at tick t, for drawing and for the test that nobody touches anybody. P.what: walk, line, eat, sit, out or do.
import { spot } from './ways.js';
import { GAP, LAG, PACE, long, onWay } from './line.js';
import { EARLY_AT } from './day.js';
const at = (v, t) => { const L = v.legs; let lo = 0, hi = L.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (L[m].a <= t) lo = m; else hi = m - 1; } return L.length && L[lo].a <= t ? lo : -1; };
/** j: which one of the family. Null: at home, or in a ride. */
export function where(res, v, j, t, P) {
  const u = t - j, i = at(v, u); P.why = null; if (i < 0) { if (!v.early) return null; const l = v.legs[0], c = spot(l.cells[0]), s = Math.max(0, 1 - (l.a - u) / 2.5); P.x = v.early[0] + (c[0] - v.early[0]) * s; P.y = v.early[1] + (c[1] - v.early[1]) * s; P.dir = 3; P.what = 'gate'; return P; }
  let l = v.legs[i]; const end = i === v.legs.length - 1; P.why = l.why ?? null;
  if (l.k === 'walk') { if (u > l.b && (end || l.gone)) return null; return step(l, u, P); }
  if (l.k === 'queue' || l.k === 'ride') { const riding = l.k === 'ride'; if (riding) l = v.legs[i - 1]; const L = res.lines[l.ri], p = l.p + j, way = L.enter(l.from, p), went = (u - l.a) * PACE; P.what = 'line'; if (went < long(way)) return onWay(way, went, P);
    let s = L.far(p); for (const [b, to] of l.moves) { const from = b + j * LAG; if (t < from) break; const goal = to < 0 ? -0.3 : L.far(to + j); s = Math.max(goal, s - (t - from) * PACE); if (to < 0 && s <= -0.3) return null; } return riding && !l.moves.length ? null : L.along(s, P); }
  if (l.k === 'stall') { P.what = 'eat'; return res.stalls[l.s].where(l.p[j], t, P); }
  if (l.k === 'sit') { P.what = 'sit'; P.dir = 2; const s = Math.min(1, u - l.a, l.b - u), c = spot(v.legs[i - 1].cells.at(-1)); P.x = c[0] + (l.x - c[0]) * s; P.y = c[1] + (l.y - c[1]) * s; return P; }
  if (l.k === 'out') { const w = res.lines[l.ri].out, s = w[1][1] - w[0][1] - (l.b - u) * PACE; if (s < 0) return null; onWay(w, s, P); P.what = 'out'; return P; }
  if (l.k === 'do') { if (u > l.b && end) return null; const c = spot(l.c); P.x = c[0]; P.y = c[1]; P.dir = 2; P.what = 'do'; return P; }
  return null; }
const step = (l, u, P) => { const n = l.cells.length - 1, s = Math.max(0, Math.min(n, u - l.a)), k = Math.floor(s), a = spot(l.cells[k]), b = spot(l.cells[Math.min(n, k + 1)]); P.x = a[0] + (b[0] - a[0]) * (s - k); P.y = a[1] + (b[1] - a[1]) * (s - k); P.dir = b[0] > a[0] ? 0 : b[0] < a[0] ? 1 : b[1] < a[1] ? 3 : 2; P.what = 'walk'; return P; };
