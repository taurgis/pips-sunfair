/**
 * @file Everything of a railway that lies still: rails and sleepers on their bed, the low bridge over the sea, the planks
 * of a crossing and the platforms of the stops. All trains of a park go into one list (`Painter.lines`).
 */
import { DIR, PLATFORM, pointAt } from '../../core/train/index.js';
import { N } from '../../shared/iso.js';
import { TRAIN } from './numbers.js';
import { DECK, RAIL, onLine } from './way.js';

/** @typedef {ReturnType<typeof import('../../core/train/index.js').readTrain>} Rails */
/** @typedef {ReturnType<typeof import('../gl/tris.js').createTris>} Tris */

/** Samples of the line between two sleepers. */
const SLEEPER = 2;
/** The platform: from how far beside the middle of the rails, and how wide. */
export const EDGE = 0.47;
export const WIDE = 1;
/** The light edge of what lies under a finger: how far beyond the bed and the platforms, and its colour. */
const RIM = 0.11;
const LIT = '#fffdf2';

const AT = { x: 0, y: 0, dx: 1, dy: 0 };

/** Which ground lies under the line at sample `k`: 'x' a crossing, 'sea', or 'bed'. */
function groundAt(rails, ground, k) {
  const { line, crossings } = rails;
  const s = k * line.step;
  for (const { from, to } of crossings) {
    if ((s >= from - 0.06 && s <= to + 0.06) || (from < 0 && s >= line.length + from - 0.06)) return 'x';
  }
  const tile = Math.min(N - 1, Math.max(0, Math.floor(line.y[k]))) * N + Math.min(N - 1, Math.max(0, Math.floor(line.x[k])));
  return ground && !ground[tile] ? 'sea' : 'bed';
}

/** The point beside sample `k`: `across` to the right of the way up the line, at `height`. */
function beside(line, k, across, height) {
  const a = Math.max(0, k - 1);
  const b = Math.min(line.n, k + 1);
  let dx = line.x[b] - line.x[a];
  let dy = line.y[b] - line.y[a];
  // A loop goes on over its start.
  if (line.closed && (k === 0 || k === line.n)) {
    dx = line.x[1] - line.x[line.n - 1];
    dy = line.y[1] - line.y[line.n - 1];
  }
  const long = Math.sqrt(dx * dx + dy * dy) || 1;
  return [line.x[k] - (dy / long) * across, height, line.y[k] + (dx / long) * across];
}

/**
 * The samples at which the line is cut: long pieces where it is straight, three samples at a time in a bend, and
 * always where the ground changes.
 */
function cutsOf(line, kinds) {
  const cuts = [0];
  const heading = (k) => Math.atan2(line.y[Math.min(line.n, k + 1)] - line.y[k], line.x[Math.min(line.n, k + 1)] - line.x[k]);
  for (let k = 0; k < line.n;) {
    const first = heading(k);
    let e = k + 1;
    while (e < line.n && e - k < 12 && kinds[e] === kinds[k]) {
      if (Math.abs(Math.sin(heading(e) - first)) > 0.02 && e - k >= 3) break;
      e++;
    }
    cuts.push(e);
    k = e;
  }
  return cuts;
}

/** A flat strip from sample `k` to `e`, between `a` and `b` across. */
function strip(tris, line, k, e, a, b, height, colour) {
  tris.quad(beside(line, k, a, height), beside(line, e, a, height), beside(line, e, b, height), beside(line, k, b, height), colour);
}

/** One rail on one piece: its bright top and its darker outer side, wider when seen from far. */
function rail(tris, line, k, e, side) {
  const at = side * TRAIN.gauge;
  const half = 0.026;
  const mid = [beside(line, k, at, RAIL), beside(line, e, at, RAIL)];
  const out = [beside(line, k, at + side, RAIL), beside(line, e, at + side, RAIL)];
  // The way across, of length `half`, at each of the two ends.
  const off = mid.map((p, i) => [(out[i][0] - p[0]) * half, 0, (out[i][2] - p[2]) * half]);
  const back = off.map((o) => [-o[0], 0, -o[2]]);
  tris.quad(mid[0], mid[1], mid[1], mid[0], '#b4c0cc', [0, 1, 0], [back[0], back[1], off[1], off[0]]);
  const low = mid.map((p) => [p[0], RAIL - 0.035, p[2]]);
  const normal = [off[0][0] / half, 0, off[0][2] / half];
  tris.quad(mid[0], mid[1], low[1], low[0], '#5f6f83', normal, [off[0], off[1], off[1], off[0]]);
}

/** The bed, the sleepers or planks, and the two rails. */
function layLine(tris, rails, ground, lit) {
  const { line } = rails;
  const kinds = Array.from({ length: line.n + 1 }, (_, k) => groundAt(rails, ground, k));
  const cuts = cutsOf(line, kinds);
  for (let i = 1; i < cuts.length; i++) {
    const [k, e] = [cuts[i - 1], cuts[i]];
    if (lit) strip(tris, line, k, e, -0.43 - RIM, 0.43 + RIM, 0.002, LIT);
    if (kinds[k] === 'bed') {
      strip(tris, line, k, e, -0.43, 0.43, 0.004, '#a58a68');
      strip(tris, line, k, e, -0.36, 0.36, 0.008, '#d6bd93');
    } else if (kinds[k] === 'x') {
      for (const [a, b] of [[-0.46, -0.31], [-0.19, -0.02], [0.02, 0.19], [0.31, 0.46]]) strip(tris, line, k, e, a, b, RAIL - 0.008, '#c9955e');
    }
    for (const side of [-1, 1]) rail(tris, line, k, e, side);
  }
  for (let k = 1, n = 0; k < line.n; k += SLEEPER, n++) {
    if (kinds[k] === 'x') continue;
    const sea = kinds[k] === 'sea';
    onLine(line, k * line.step, AT);
    const [ux, uy] = [AT.dx, AT.dy];
    const [long, wide] = sea ? [0.24, 0.46] : [0.1, 0.36];
    const at = (a, b) => [AT.x + ux * a - uy * b, 0.035, AT.y + uy * a + ux * b];
    const colour = sea ? (n % 2 ? '#c08a55' : '#ad7843') : '#8a5f3c';
    tris.quad(at(-long / 2, -wide), at(long / 2, -wide), at(long / 2, wide), at(-long / 2, wide), colour);
    if (sea && n % 4 === 0) {
      for (const side of [-1, 1]) tris.box([AT.x - uy * wide * side, AT.y + ux * wide * side], [ux, uy], 0.08, 0.08, -0.42, 0.1, '#8a5f3c');
    }
  }
  if (!rails.closed) buffers(tris, line);
}

/** A red beam on two posts at each end of a line that is no loop. */
function buffers(tris, line) {
  for (const [s, out] of [[0, -1], [line.length, 1]]) {
    onLine(line, s, AT);
    const middle = [AT.x + AT.dx * 0.1 * out, AT.y + AT.dy * 0.1 * out];
    tris.box(middle, [-AT.dy, AT.dx], 0.68, 0.09, 0.2, 0.34, '#e84a3f');
    for (const side of [-1, 1]) tris.box([middle[0] - AT.dy * 0.28 * side, middle[1] + AT.dx * 0.28 * side], [AT.dx, AT.dy], 0.08, 0.08, 0, 0.36, '#9a6238');
  }
}

/**
 * The floor of the platform of a stop, in its own measures: `along` from where its first tile begins, `out` from the
 * middle of the rails.
 * @param {Rails} rails @param {Rails['stops'][number]} stop
 */
export function platformOf(rails, stop) {
  const [a, b] = DIR[stop.dir];
  const [c, d] = DIR[(stop.dir + stop.side * 2 + 8) % 8];
  const step = Math.sqrt(a * a + b * b);
  const [ux, uy, nx, ny] = [a / step, b / step, c / step, d / step];
  const first = rails.way[stop.at % rails.way.length] >> 3;
  const x = (first % N) + 0.5 - a / 2;
  const y = Math.floor(first / N) + 0.5 - b / 2;
  return {
    long: PLATFORM * step, ux, uy, nx, ny,
    at: (along, out, height = DECK) => [x + ux * along + nx * out, height, y + uy * along + ny * out],
  };
}

/** The wooden floor with its light edge and red marks, and a low fence at the back. */
function layPlatform(tris, rails, stop, lit) {
  const { at, long, ux, uy, nx, ny } = platformOf(rails, stop);
  const back = EDGE + WIDE;
  if (lit) {
    const under = (along, out) => at(along, out, 0.002);
    tris.quad(under(-RIM, EDGE - RIM), under(long + RIM, EDGE - RIM), under(long + RIM, back + RIM), under(-RIM, back + RIM), LIT);
  }
  const planks = Math.round(long / 0.25);
  for (let i = 0; i < planks; i++) {
    const [from, to] = [(long * i) / planks, (long * (i + 1)) / planks];
    tris.quad(at(from, EDGE), at(to, EDGE), at(to, back), at(from, back), i % 2 ? '#e2b880' : '#d6a86c');
  }
  for (const [out, way] of [[EDGE, -1], [back, 1]]) {
    tris.quad(at(0, out), at(long, out), at(long, out, 0), at(0, out, 0), '#a87b48', [nx * way, 0, ny * way]);
  }
  for (const [along, way] of [[0, -1], [long, 1]]) {
    tris.quad(at(along, EDGE), at(along, back), at(along, back, 0), at(along, EDGE, 0), '#a87b48', [ux * way, 0, uy * way]);
  }
  tris.quad(at(0, EDGE, DECK + 0.003), at(long, EDGE, DECK + 0.003), at(long, EDGE + 0.09, DECK + 0.003), at(0, EDGE + 0.09, DECK + 0.003), '#fff1d6');
  for (let i = 0; i < 12; i++) {
    const from = (long * (i + 0.2)) / 12;
    const to = (long * (i + 0.7)) / 12;
    const [near, far] = [EDGE + 0.11, EDGE + 0.15];
    const top = DECK + 0.005;
    tris.quad(at(from, near, top), at(to, near, top), at(to, far, top), at(from, far, top), '#e84a3f');
  }
  const posts = 6;
  for (let i = 0; i <= posts; i++) {
    const [px, , py] = at(0.05 + ((long - 0.1) * i) / posts, back - 0.03);
    tris.box([px, py], [ux, uy], 0.05, 0.05, DECK, 0.52, '#9a6238');
  }
  const [mx, , my] = at(long / 2, back - 0.03);
  tris.box([mx, my], [ux, uy], long - 0.1, 0.03, 0.42, 0.48, '#c9955e');
}

/**
 * The triangles of all railways. `lit`: they lie under a finger, not yet there, with a light edge round them.
 * @param {Rails[]} list @param {Uint8Array|null} ground 0 where there is sea
 * @param {Tris} tris @returns {Tris}
 */
export function layRails(list, ground, tris, lit = false) {
  for (const rails of list) {
    layLine(tris, rails, ground, lit);
    for (const stop of rails.stops) layPlatform(tris, rails, stop, lit);
  }
  return tris;
}

const END = { x: 0, y: 0 };

/**
 * Where the barriers of a railway stand: two at each end of a crossing, on both sides of the rails, their arms along the
 * rails across half of the path.
 */
export function gatesOf(rails) {
  const out = [];
  for (const [i, crossing] of rails.crossings.entries()) {
    const long = (crossing.to - crossing.from) / 2;
    for (const [s, way] of [[crossing.from, 1], [crossing.to, -1]]) {
      onLine(rails.line, s, AT);
      pointAt(rails.line, s, END);
      for (const side of [-1, 1]) {
        out.push({
          crossing: i, x: END.x - AT.dy * 0.54 * side + AT.dx * 0.06 * way, y: END.y + AT.dx * 0.54 * side + AT.dy * 0.06 * way,
          dx: AT.dx * way, dy: AT.dy * way, long,
        });
      }
    }
  }
  return out;
}
