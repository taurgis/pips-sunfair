// The little train in the day that is worked out ahead: who takes it, from which stop to which, on which seat. No DOM, no chance.
import { N, spot } from './big-rules.js';
import { DIR, EARLY_SHUT, HALT, LATE_SHUT, PLAT, TRAIN } from './train-line.js';
/** Where the middle of wagon w is, in tiles behind the front of the train. */
export const carAt = (w) => TRAIN.engine + TRAIN.car * (w + 0.5);
export const DECK = 0.12; // how high the platform is
const LANE = 0.2, ROW = 0.52, BACK = 0.8, WALK = 0.5; // from the edge: who gets off, who waits, who comes in; tiles in a tick
/** A stop seen from the platform: along the train and away from it, to a place in the park. */
export function frameOf(h) { const [a, b] = DIR[h.d], [u, v] = DIR[(h.d + h.side * 2 + 8) % 8]; const ox = h.rails[0] % N + 0.5 - a * 0.5 + u * 0.5, oy = ((h.rails[0] / N) | 0) + 0.5 - b * 0.5 + v * 0.5; return (l, w) => [ox + a * l + u * w, oy + b * l + v * w]; }
/** The place of a seat in the platform's own measure: four in each wagon, shoulder to shoulder, the front of the train first. */
export const slotAt = (seat) => HALT - 0.4 - carAt(seat >> 2) + 0.45 - (seat & 3) * 0.3;
/** Where a seat is in its wagon: [to the right, to the front]. The one who boards first sits at the far side. */
export const chair = (seat, side) => [(seat & 1 ? 1 : -1) * side * 0.155, (seat & 3) < 2 ? 0.22 : -0.3];
/** Every basket has one door, in the middle: who sits at the far side never climbs over somebody. In the platform's own measure. */
const doorOf = (seat) => HALT - 0.4 - carAt(seat >> 2) - 0.04;
const STEP = 1, SIT = 0.8, CLEAR = 0.24; // ticks from the row to the door, from the door to the seat; how near two middles may come
const chairAt = (h, seat) => { const [cx, cz] = chair(seat, h.side); return [HALT - 0.4 - carAt(seat >> 2) + cz, -0.5 + cx * h.side]; };
/** Where somebody is on a list of [tick, along, away] at tick t; before and after it they stay where they are. */
const P = [0, 0, 0, 0]; const spotIn = (p, t, o) => { let i = 0; while (i < p.length - 1 && p[i + 1][0] <= t) i++; const a = p[i], b = p[i + 1]; if (!b || t <= a[0]) { P[o] = a[1]; P[o + 1] = a[2]; return; } const f = (t - a[0]) / (b[0] - a[0]); P[o] = a[1] + (b[1] - a[1]) * f; P[o + 1] = a[2] + (b[2] - a[2]) * f; };
/** Until when somebody on such a list stays where they are at tick t. */
const still = (p, t) => { if (t < p[0][0]) return p[0][0]; for (let i = 0; i < p.length - 1; i++) if (t < p[i + 1][0]) return p[i][1] === p[i + 1][1] && p[i][2] === p[i + 1][2] ? p[i + 1][0] : t; return 1e9; };
export function createTrain(line, tt) {
  const { visits } = tt; const used = new Uint16Array(visits.length); const at_ = line.stops.map(() => []); visits.forEach((v, i) => at_[v.stop].push(i)); const frames = line.stops.map(frameOf);
  // At the open end of a platform two quarters of the path tile lie beside it: who comes in uses the one at the back, who leaves the one at the edge.
  const quarter = (h, F, w) => { const [x, y] = F(h.end ? PLAT + 0.25 : -0.25, w); let best = 0, m = 9; for (let k = 0; k < 4; k++) { const [a, b] = spot((h.gate << 2) | k); const d = Math.abs(a - x) + Math.abs(b - y); if (d < m) { m = d; best = k; } } return best; };
  const gate = line.stops.map((h, i) => ({ tile: h.gate, in: quarter(h, frames[i], BACK), out: quarter(h, frames[i], LANE) }));
  const moves = line.stops.map(() => []); // who is on each platform, where and when
  const enough = (h, seat) => (h.end ? PLAT - slotAt(seat) : slotAt(seat)) / WALK + 2.2;
  /** Do these two keep clear of each other, as long as both are there? Looked at only while one of them moves. */
  const clear = (p, q) => { const e = Math.min(p.at.at(-1)[0], q.at.at(-1)[0], p.till, q.till) + 0.2; let t = Math.max(p.at[0][0], q.at[0][0], p.from, q.from); const z = Math.min(p.till, q.till); if (t > z) return true; for (; t <= z; t = t >= e ? z + 1 : Math.max(t + 0.2, Math.min(still(p.at, t), still(q.at, t)))) { spotIn(p.at, t, 0); spotIn(q.at, t, 2); const x = P[0] - P[2], y = P[1] - P[3]; if (x * x + y * y < CLEAR * CLEAR) return false; } return true; };
  const fits = (stop, p) => { for (const q of moves[stop]) if (q.till >= p.from && q.from <= p.till && !clear(p, q)) return false; return true; };
  /** Coming in at tick t: along the back to their place in the row, and at tick s through the door to the seat. */
  const stepIn = (i, seat, t, s) => { const h = line.stops[visits[i].stop], l = slotAt(seat), end = h.end ? PLAT : 0, c = chairAt(h, seat), u = t + 0.5 + Math.abs(end - l) / WALK; return { from: t + 0.5, till: visits[i].dep, at: [[t + 0.5, end, BACK], [u, l, BACK], [u + 0.6, l, ROW], [s, l, ROW], [s + STEP, doorOf(seat), -0.3], [s + STEP + SIT, ...c]] }; };
  /** Going out at tick s, to be on the path at tick u: straight along the edge, or first to a place in the row until the path is free. */
  const stepOut = (j, seat, s, u, wait) => { const h = line.stops[visits[j].stop], l = slotAt(seat), out = h.end ? PLAT : 0, e = u - 0.5, g = e - Math.abs(out - l) / WALK; const at = [[s, ...chairAt(h, seat)], [s + SIT, doorOf(seat), -0.3]]; if (wait) at.push([s + SIT + STEP, l, ROW], [g - 0.7, l, ROW]); at.push([g, l, LANE], [e, out, LANE]); return { from: visits[j].arr, till: e, at, wait }; };
  /** Who comes in steps in as late as they can, one by one: that leaves the doors free for who gets off. */
  const wayIn = (i, seat, t) => { const { arr, dep } = visits[i]; for (let s = dep - 0.3 - STEP - SIT; s >= arr + 0.5; s -= 0.4) { const p = stepIn(i, seat, t, s); if (fits(visits[i].stop, p)) return p; } return null; };
  /** The next train from stop a to stop b for who stands at the gate of a at tick t. lap: all the way round. */
  const next = (a, b, t) => { const i = at_[a].find((j) => visits[j].arr > t + 1); if (i === undefined) return null; const j = at_[b].find((k) => k > i); if (j === undefined || j + 1 >= visits.length || visits[j + 1].arr > 1190) return null; const before = at_[a].filter((k) => k < i).at(-1); if (before !== undefined && visits[before].dep > t) return null; let m = 0; for (let k = i; k < j; k++) m |= used[k]; m |= (i ? used[i - 1] : 0) | used[j]; /* never a seat that somebody leaves or takes at the same halt: so nobody trades places in a door, and who cannot get off can always stay seated */ for (let k = 0; k < TRAIN.seats; k++) { const seat = (k * 5) % TRAIN.seats; if (m >> seat & 1 || t + enough(line.stops[a], seat) > visits[i].arr) continue; const way = wayIn(i, seat, t); if (way) return { i, j, seat, a, b, way, from: visits[i].arr, to: early(j, seat) }; } return null; };
  /** Takes the seat, and gives the bits of the day up to the halt where they want to get off. p0: where they are on the path at tick t. */
  const take = (q, t, p0, id) => { for (let i = q.i; i < q.j; i++) used[i] |= 1 << q.seat; moves[q.a].push(q.way); const A = line.stops[q.a], F = frames[q.a], sit = q.way.at[5];
    const pts = [[t, ...p0, 0], ...q.way.at.map(([u, l, w], k) => [u, ...F(l, w), k < 4 ? DECK : 0.36, k === 4 ? 1 : 0])];
    return [{ k: 'go', a: t, b: sit[0], pts, id }, { k: 'train', a: sit[0], b: visits[q.j].arr + 0.5, id, seat: q.seat, side: A.side, i: q.i, j: q.j }]; };
  const early = (j, seat) => Math.ceil(visits[j].arr + 0.5 + SIT + STEP + 0.5 + Math.abs((line.stops[visits[j].stop].end ? PLAT : 0) - slotAt(seat)) / WALK);
  /** How long after a halt somebody may still stand at the edge: until the next train comes. */
  const until = (j) => (at_[visits[j].stop].find((k) => k > j) === undefined ? visits[j].dep + 60 : visits[at_[visits[j].stop].find((k) => k > j)].arr - 3);
  /** The way out for who is on the path at tick u: they stay seated as long as they can, and wait in the row only when the train must go. Null when somebody is in the way. */
  const wayOut = (j, seat, u) => { const { arr, dep, stop } = visits[j]; if (u - 0.5 > until(j)) return null; const h = line.stops[stop], g = u - 0.5 - Math.abs((h.end ? PLAT : 0) - slotAt(seat)) / WALK; if (g < dep - 0.5) { const p = stepOut(j, seat, g - SIT - STEP, u, false); if (g - SIT - STEP >= arr + 0.5 && fits(stop, p)) return p; } for (let s = Math.min(dep - 0.5, g - 1) - SIT - STEP; s >= arr + 0.5; s -= 0.4) { const p = stepOut(j, seat, s, u, true); if (fits(stop, p)) return p; } return null; };
  const may = (j, seat, u) => wayOut(j, seat, u) !== null;
  /** Stays seated one halt more. The next halt, or -1 when somebody else has the seat. */
  const stay = (j, seat) => { if (j + 1 >= visits.length || used[j] >> seat & 1 || visits[j + 1].arr > 1190) return -1; used[j] |= 1 << seat; return j + 1; };
  /** Gets off, to be on the path at tick u. Gives the bit of the day. */
  const leave = (j, seat, u, id) => { const o = wayOut(j, seat, u), b = visits[j].stop, G = frames[b]; moves[b].push(o); const [x, y] = spot((line.stops[b].gate << 2) | gate[b].out); 
    return { k: 'go', a: o.at[0][0], b: u, id, pts: [...o.at.map(([t, l, w], i) => [t, ...G(l, w), i < 2 ? 0.36 : DECK, i === 2 ? 1 : 0]), [u, x, y, 0]] }; };
  /** For each crossing the ticks when nobody may be on it. */
  const closed = (each) => line.cross.forEach((c, k) => { for (const [a, b] of tt.shut[k]) for (let t = Math.floor(a - EARLY_SHUT); t <= Math.ceil(b + LATE_SHUT); t++) if (t >= 0) for (const i of c.tiles) each(i, t); });
  return { gate, next, take, early, may, stay, leave, closed, visits, line, tt, load: used }; }
/** Where somebody is on the way from a gate to a seat, or back. Gives [x, y, height, step, dx, dy]. */
const O = [0, 0, 0, 0, 0, 1]; export function going(l, t) { const p = l.pts; let i = 1; while (i < p.length - 1 && p[i][0] <= t) i++; const a = p[i - 1], b = p[i]; const f = Math.min(1, Math.max(0, (t - a[0]) / Math.max(1e-6, b[0] - a[0]))); O[0] = a[1] + (b[1] - a[1]) * f; O[1] = a[2] + (b[2] - a[2]) * f; O[2] = a[3] + (b[3] - a[3]) * f + (b[4] ? 0.9 * f * (1 - f) : 0); O[4] = b[1] - a[1]; O[5] = b[2] - a[2]; O[3] = Math.abs(O[4]) + Math.abs(O[5]) > 0.02 ? (b[4] ? 2 : 1) : 0; return O; }
