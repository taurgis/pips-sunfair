// The little train in the day that is worked out ahead: who takes it, from which stop to which, on which seat. No DOM, no chance.
import { N } from './big-rules.js';
import { DIR, EARLY_SHUT, HALT, LATE_SHUT, PLAT, TRAIN } from './train-line.js';
/** Where the middle of wagon w is, in tiles behind the front of the train. */
export const carAt = (w) => TRAIN.engine + TRAIN.car * (w + 0.5);
export const DECK = 0.12; // how high the platform is
const LANE = 0.2, ROW = 0.52, BACK = 0.8, HOP = 1.2, WALK = 0.5; // from the edge: who gets off, who waits, who comes in; ticks of a hop; tiles in a tick
/** A stop seen from the platform: along the train and away from it, to a place in the park. */
export function frameOf(h) { const [a, b] = DIR[h.d], [u, v] = DIR[(h.d + h.side * 2 + 8) % 8]; const ox = h.rails[0] % N + 0.5 - a * 0.5 + u * 0.5, oy = ((h.rails[0] / N) | 0) + 0.5 - b * 0.5 + v * 0.5; return (l, w) => [ox + a * l + u * w, oy + b * l + v * w]; }
/** The place of a seat in the platform's own measure: four in each wagon, shoulder to shoulder, the front of the train first. */
export const slotAt = (seat) => HALT - 0.4 - carAt(seat >> 2) + 0.45 - (seat & 3) * 0.3;
/** Where a seat is in its wagon: [to the right, to the front]. The one who boards first sits at the far side. */
export const chair = (seat, side) => [(seat & 1 ? 1 : -1) * side * 0.155, (seat & 3) < 2 ? 0.22 : -0.3];
/** When seat k may step in: when everybody who got off before it has gone by. */
const stepIn = (h, seat) => { const l = slotAt(seat); const last = h.end ? slotAt(TRAIN.seats - 1) : slotAt(0); return 0.5 + HOP + (Math.abs(l - last) + 0.34) / WALK + (seat & 1 ? 0.35 : 0); };
export function createTrain(line, tt) {
  const { visits } = tt; const used = new Uint16Array(visits.length); const at_ = line.stops.map(() => []); visits.forEach((v, i) => at_[v.stop].push(i)); const frames = line.stops.map(frameOf);
  const gate = line.stops.map((h) => ({ tile: h.gate, dx: (h.plat[h.end ? PLAT - 1 : 0] % N) - (h.gate % N), dy: ((h.plat[h.end ? PLAT - 1 : 0] / N) | 0) - ((h.gate / N) | 0) }));
  const seatFor = (a, b) => { let m = 0; for (let i = a; i < b; i++) m |= used[i]; for (let q = 0; q < TRAIN.seats; q++) { const s = (q * 5) % TRAIN.seats; if (!(m >> s & 1)) return s; } return -1; };
  const enough = (h, seat) => (h.end ? PLAT - slotAt(seat) : slotAt(seat)) / WALK + 2.2;
  /** The next train from stop a to stop b for who stands at the gate of a at tick t. lap: all the way round. */
  const next = (a, b, t) => { const i = at_[a].find((j) => visits[j].arr > t + 1); if (i === undefined) return null; const j = at_[b].find((k) => k > i); if (j === undefined || visits[j].arr > 1190) return null; const before = at_[a].filter((k) => k < i).at(-1); if (before !== undefined && visits[before].dep > t) return null; const seat = seatFor(i, j); if (seat < 0 || t + enough(line.stops[a], seat) > visits[i].arr) return null; return { i, j, seat, a, b, from: visits[i].arr, to: visits[j].arr + 0.5 + HOP + (line.stops[b].end ? PLAT - slotAt(seat) : slotAt(seat)) / WALK + 0.5 }; };
  /** Takes the seat, and gives the bits of the day for it. p0: where the visitor stands at the gate. */
  const take = (q, t, p0, id) => { for (let i = q.i; i < q.j; i++) used[i] |= 1 << q.seat; const A = line.stops[q.a], B = line.stops[q.b], F = frames[q.a], G = frames[q.b]; const l = slotAt(q.seat), end = A.end ? PLAT : 0, out = B.end ? PLAT : 0; const [cx, cz] = chair(q.seat, A.side) , lz = HALT - 0.4 - carAt(q.seat >> 2) + cz;
    const pts = [[t, ...p0, 0]]; let u = t + 1; pts.push([u, ...F(end, BACK), DECK]); u += Math.abs(end - l) / WALK; pts.push([u, ...F(l, BACK), DECK]); u += 0.6; pts.push([u, ...F(l, ROW), DECK]); const on = visits[q.i].arr + stepIn(A, q.seat); pts.push([on, ...F(l, ROW), DECK]); pts.push([on + HOP, ...F(lz, -0.5 + cx * A.side), 0.36, 1]);
    const off = visits[q.j].arr + 0.5; const back = [[off, ...G(lz, -0.5 + cx * B.side), 0.36]]; /* the same seat, seen from the other platform */ back.push([off + HOP, ...G(l, LANE), DECK, 1]); const e = off + HOP + Math.abs(out - l) / WALK; back.push([e, ...G(out, LANE), DECK]); back.push([Math.ceil(e + 0.4), ...G(out + (B.end ? 0.2 : -0.2), LANE + 0.06), 0]);
    return { legs: [{ k: 'go', a: t, b: on + HOP, pts, id }, { k: 'train', a: on + HOP, b: off, id, seat: q.seat, side: A.side, i: q.i, j: q.j }, { k: 'go', a: off, b: back.at(-1)[0], pts: back, id }], t: back.at(-1)[0] }; };
  /** For each crossing the ticks when nobody may be on it. */
  const closed = (each) => line.cross.forEach((c, k) => { for (const [a, b] of tt.shut[k]) for (let t = Math.floor(a - EARLY_SHUT); t <= Math.ceil(b + LATE_SHUT); t++) if (t >= 0) for (const i of c.tiles) each(i, t); });
  return { gate, next, take, closed, visits, line, tt, load: used }; }
/** Where somebody is on the way from a gate to a seat, or back. Gives [x, y, height, step, dx, dy]. */
const O = [0, 0, 0, 0, 0, 1]; export function going(l, t) { const p = l.pts; let i = 1; while (i < p.length - 1 && p[i][0] <= t) i++; const a = p[i - 1], b = p[i]; const f = Math.min(1, Math.max(0, (t - a[0]) / Math.max(1e-6, b[0] - a[0]))); O[0] = a[1] + (b[1] - a[1]) * f; O[1] = a[2] + (b[2] - a[2]) * f; O[2] = a[3] + (b[3] - a[3]) * f + (b[4] ? 0.9 * f * (1 - f) : 0); O[4] = b[1] - a[1]; O[5] = b[2] - a[2]; O[3] = Math.abs(O[4]) + Math.abs(O[5]) > 0.02 ? (b[4] ? 2 : 1) : 0; return O; }
