// The line in the yard of a ride. First come, first on. Everybody has a place of their own, and the line moves up like a real one:
// the front starts, the next one follows a moment later. The way out is on the other side, so nobody meets.
//
//      ride        door in on the left, way out on the right (or the other way round)
//   0 1 2 3 4 5 |
//   . . . 8 7 6 | out     rows go to and fro; new ones come from the lane below, straight up through empty rows
//   ---lane-----|
//   ###path#####v
import { N } from './ways.js';
export const GAP = 0.34, ROW = 0.3, PACE = 0.5, LAG = 0.25; // tiles between two; tiles a tick; ticks before the next one follows
const EXIT = 0.25, EDGE = 0.2, LANE = 0.12, CLEAR = 0.42;
/** q: { w, h, f } of the ride. r: { x, y, east } ; east: the way out is on the right. */
export function makeLine(q, r) {
  const across = Math.floor((q.w - EXIT - GAP - EDGE) / GAP + 1e-6) + 1; const rows = []; for (let y = q.f + 0.22; y <= q.h - CLEAR + 1e-6; y += ROW) rows.push(y);
  const X = (u) => (r.east ? r.x + u : r.x + q.w - u), size = across * rows.length;
  const place = (p) => { const row = (p / across) | 0, k = p % across; return [X(EDGE + (row & 1 ? across - 1 - k : k) * GAP), r.y + rows[row]]; };
  const far = (p) => ((p / across) | 0) * (GAP * (across - 1) + ROW) + (p % across) * GAP; // how far place p is from the front, along the line
  /** The point at distance s along the line; below 0 it goes in at the door. */
  const along = (s, P) => { if (s < 0) { const a = place(0); P.x = a[0]; P.y = a[1] + s; P.dir = 3; return P; } const lap = GAP * (across - 1) + ROW; const row = Math.min(rows.length - 1, (s / lap) | 0), u = s - row * lap, wide = GAP * (across - 1); const back = row & 1;
    if (u <= wide) { P.x = X(EDGE + (back ? wide - u : u)); P.y = r.y + rows[row]; P.dir = (back ? 1 : 0) ^ (r.east ? 1 : 0) ? 0 : 1; } else { P.x = X(EDGE + (back ? 0 : wide)); P.y = r.y + rows[row] + (u - wide); P.dir = 3; } return P; };
  const lane = r.y + q.h - LANE;
  /** From the path to place p: into the lane, along it, straight up. */
  const enter = (from, p) => { const [x, y] = place(p); return [from, [from[0], lane], [x, lane], [x, y]]; };
  const outX = X(q.w - EXIT), out = [[outX, r.y + q.f], [outX, r.y + q.h + 0.25]];
  return { size, across, place, far, along, enter, out, outTime: Math.ceil((q.h + 0.25 - q.f) / PACE) };
}
export const long = (p) => { let s = 0; for (let i = 1; i < p.length; i++) s += Math.abs(p[i][0] - p[i - 1][0]) + Math.abs(p[i][1] - p[i - 1][1]); return s; };
/** A point on a way of straight bits, none of them slanting. */
export const onWay = (p, s, P) => { for (let i = 1; i < p.length; i++) { const dx = p[i][0] - p[i - 1][0], dy = p[i][1] - p[i - 1][1], l = Math.abs(dx) + Math.abs(dy); if (s <= l || i === p.length - 1) { const u = l ? Math.min(1, s / l) : 1; P.x = p[i - 1][0] + dx * u; P.y = p[i - 1][1] + dy * u; P.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 1) : dy < 0 ? 3 : 2; return P; } s -= l; } return P; };
