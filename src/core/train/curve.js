/**
 * @file The smooth line that the train runs on: from the middle of a tile to the middle of the next, with a bend
 * wherever it turns. Only + - * / and Math.sqrt, so that it is the same on every device.
 */
import { N } from '../../shared/iso.js';
import { CORNER, DIR, SAMPLE } from './constants.js';
import { dirIn, tileIn } from './way.js';

const BEND = 8; // pieces of a bend

const distance = (a, b) => Math.sqrt((b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1]));
const unit = (dir) => {
  const [a, b] = DIR[dir];
  const long = Math.sqrt(a * a + b * b);
  return [a / long, b / long];
};
const middle = (value) => [(tileIn(value) % N) + 0.5, Math.floor(tileIn(value) / N) + 0.5];

/** The points of the line before they are spread evenly, and which of them is the middle of each tile. */
function points(way, closed) {
  const n = way.length;
  const raw = [];
  const mid = [];
  for (let k = 0; k < n; k++) {
    const c = middle(way[k]);
    const last = !closed && k === n - 1;
    const first = !closed && k === 0;
    const into = dirIn(way[first ? 1 : k]);
    const out = dirIn(way[last ? k : (k + 1) % n]);
    if (first) raw.push([c[0] - unit(into)[0] * 0.5, c[1] - unit(into)[1] * 0.5]);
    if (into === out || first || last) {
      mid.push(raw.length);
      raw.push(c);
    } else {
      const u = unit(into);
      const v = unit(out);
      const a = [c[0] - u[0] * CORNER, c[1] - u[1] * CORNER];
      const b = [c[0] + v[0] * CORNER, c[1] + v[1] * CORNER];
      mid.push(raw.length + BEND / 2);
      for (let q = 0; q <= BEND; q++) {
        const f = q / BEND;
        const g = 1 - f;
        raw.push([g * g * a[0] + 2 * f * g * c[0] + f * f * b[0], g * g * a[1] + 2 * f * g * c[1] + f * f * b[1]]);
      }
    }
    if (last) raw.push([c[0] + unit(out)[0] * 0.5, c[1] + unit(out)[1] * 0.5]);
  }
  return { raw, mid };
}

/**
 * The line of a railway with its points evenly apart. A loop ends where it began.
 * @param {number[]} way as it is saved
 * @param {boolean} closed
 */
export function lineOf(way, closed) {
  const { raw, mid } = points(way, closed);
  if (closed) raw.push(raw[0]);
  const gone = [0];
  for (let i = 1; i < raw.length; i++) gone.push(gone[i - 1] + distance(raw[i - 1], raw[i]));
  const length = gone[gone.length - 1];
  const n = Math.max(1, Math.floor(length / SAMPLE + 0.5));
  const step = length / n;
  const x = new Float64Array(n + 1);
  const y = new Float64Array(n + 1);
  let i = 1;
  for (let k = 0; k <= n; k++) {
    const s = length * k / n;
    while (i < raw.length - 1 && gone[i] < s) i++;
    const part = gone[i] - gone[i - 1];
    const f = part > 0 ? (s - gone[i - 1]) / part : 0;
    x[k] = raw[i - 1][0] + (raw[i][0] - raw[i - 1][0]) * f;
    y[k] = raw[i - 1][1] + (raw[i][1] - raw[i - 1][1]) * f;
  }
  return { x, y, n, step, length, closed, mid: Float64Array.from(mid, (at) => gone[at]) };
}

/** A distance along the line brought onto it: round a loop, or held at the ends. */
export function along(line, s) {
  if (line.closed) return s - line.length * Math.floor(s / line.length);
  return Math.min(line.length, Math.max(0, s));
}

/** Writes the point at distance `s` into `out`. */
export function pointAt(line, s, out) {
  const at = along(line, s) / line.step;
  const k = Math.min(line.n - 1, Math.floor(at));
  const f = at - k;
  out.x = line.x[k] + (line.x[k + 1] - line.x[k]) * f;
  out.y = line.y[k] + (line.y[k + 1] - line.y[k]) * f;
  return out;
}
