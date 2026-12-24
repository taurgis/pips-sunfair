/**
 * @file From what a finger drew to a line that can be followed: on land, without wrinkles, round and large
 * enough to hold a station, a lift and a way back.
 */
import { clamp, length, nearest } from './maths.js';
import { SHORTEST_LINE, SIZE } from './rules.js';

const EDGE = 2.5;

export function lengthOf(points, closed = false) {
  let total = 0;
  for (let i = 1; i < points.length; i++) total += length(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  if (closed && points.length > 1) {
    const a = points[0];
    const b = points[points.length - 1];
    total += length(a[0] - b[0], a[1] - b[1]);
  }
  return total;
}

/** The same line with its points `step` apart. */
function resample(points, step, closed = false) {
  const line = closed ? [...points, points[0]] : points;
  const total = lengthOf(line);
  const count = Math.max(1, nearest(total / step));
  const out = [];
  let i = 1;
  let gone = 0;
  let part = length(line[1][0] - line[0][0], line[1][1] - line[0][1]);
  for (let k = 0; k < (closed ? count : count + 1); k++) {
    const s = total * k / count;
    while (i < line.length - 1 && gone + part < s) {
      gone += part;
      i++;
      part = length(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
    }
    const f = part > 0 ? clamp((s - gone) / part, 0, 1) : 0;
    out.push([line[i - 1][0] + (line[i][0] - line[i - 1][0]) * f, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * f]);
  }
  return out;
}

/** The nearest place on land where a track may be. */
function ashore([x, y], site) {
  const px = clamp(x, EDGE, SIZE - EDGE);
  const py = clamp(y, EDGE, SIZE - EDGE);
  if (site.open(Math.floor(px), Math.floor(py))) return [px, py];
  for (let r = 1; r < SIZE; r++) {
    let best = null;
    let far = Infinity;
    for (let v = -r; v <= r; v++) {
      for (let u = -r; u <= r; u++) {
        if (Math.max(Math.abs(u), Math.abs(v)) !== r) continue;
        const tx = Math.floor(px) + u;
        const ty = Math.floor(py) + v;
        if (tx < 0 || ty < 0 || tx >= SIZE || ty >= SIZE || !site.open(tx, ty)) continue;
        const d = (tx + 0.5 - px) * (tx + 0.5 - px) + (ty + 0.5 - py) * (ty + 0.5 - py);
        if (d < far) {
          far = d;
          best = [tx + 0.5, ty + 0.5];
        }
      }
    }
    if (best) return best;
  }
  return [px, py];
}

/** Takes out the wrinkles of a finger: the mean over a little more than a tile, three times. */
function smooth(points) {
  let line = points;
  const n = line.length;
  for (let r = 0; r < 3; r++) {
    line = line.map((p, i) => {
      // near the two ends the window is smaller, so that the ends stay where they were drawn
      const w = Math.min(3, i, n - 1 - i);
      let x = 0;
      let y = 0;
      for (let k = -w; k <= w; k++) {
        x += line[i + k][0];
        y += line[i + k][1];
      }
      return [x / (2 * w + 1), y / (2 * w + 1)];
    });
  }
  return line;
}

/** A line made bigger round its middle, and kept on the island. */
export function grow(points, times, site) {
  let cx = 0;
  let cy = 0;
  for (const [x, y] of points) {
    cx += x;
    cy += y;
  }
  cx /= points.length;
  cy /= points.length;
  return points.map(([x, y]) => ashore([cx + (x - cx) * times, cy + (y - cy) * times], site));
}

/**
 * The line to follow, points half a tile apart, or null when it was only a tap.
 * A line that is too short or too thin to hold a coaster is made bigger; every line can become one.
 */
export function cleanStroke(raw, site, shortest) {
  const usable = raw.filter((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]));
  const kept = [];
  for (const p of usable) {
    const last = kept[kept.length - 1];
    if (!last || length(p[0] - last[0], p[1] - last[1]) >= 0.25) kept.push([p[0], p[1]]);
  }
  if (kept.length < 3 || lengthOf(kept) < shortest) return null;
  let line = resample(kept.map((p) => ashore(p, site)), 0.5);
  line = smooth(line);
  const xs = line.map((p) => p[0]);
  const ys = line.map((p) => p[1]);
  const wide = Math.max(...xs) - Math.min(...xs);
  const deep = Math.max(...ys) - Math.min(...ys);
  // a straight or thin line gets a way back beside itself
  if (Math.min(wide, deep) < 5 && Math.max(wide, deep) > 2 * Math.min(wide, deep)) line = loopOf(line, site);
  const around = lengthOf(line, true);
  if (around < SHORTEST_LINE) line = grow(line, SHORTEST_LINE / Math.max(1, around), site);
  return resample(line.length > 2 ? line : kept, 0.5);
}

/** Out along the line and back beside it, on the side towards the middle of the island. */
function loopOf(line, site) {
  const a = line[0];
  const b = line[line.length - 1];
  let nx = -(b[1] - a[1]);
  let ny = b[0] - a[0];
  const l = length(nx, ny) || 1;
  nx /= l;
  ny /= l;
  if (nx * (SIZE / 2 - a[0]) + ny * (SIZE / 2 - a[1]) < 0) {
    nx = -nx;
    ny = -ny;
  }
  const back = line.slice().reverse().map(([x, y]) => ashore([x + nx * 6, y + ny * 6], site));
  return resample([...line, ...back], 0.5);
}

/** A round in the shape of a running track over the same ground, for when the drawn line cannot be followed. */
export function ovalOf(line, site, turn = 1) {
  const xs = line.map((p) => p[0]);
  const ys = line.map((p) => p[1]);
  const cx = (Math.max(...xs) + Math.min(...xs)) / 2;
  const cy = (Math.max(...ys) + Math.min(...ys)) / 2;
  const half = clamp((Math.max(...xs) - Math.min(...xs)) / 2, 8, 14);
  const deep = clamp((Math.max(...ys) - Math.min(...ys)) / 2, 3, 8);
  const corner = Math.min(deep, 3);
  const points = [
    [cx - half + corner, cy - deep], [cx + half - corner, cy - deep], [cx + half, cy - deep + corner], [cx + half, cy + deep - corner],
    [cx + half - corner, cy + deep], [cx - half + corner, cy + deep], [cx - half, cy + deep - corner], [cx - half, cy - deep + corner],
  ];
  if (turn < 0) points.reverse();
  return resample([...points, points[0]].map((p) => ashore(p, site)), 0.5);
}
