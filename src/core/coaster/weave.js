/**
 * @file A track with its pieces: the samples of the plain way, and in place of the stretch of each piece the samples of its
 * curve (pieces.js). A track with pieces also has the frame of the rails at each sample, because a looping has no slope that
 * a row of heights could tell: `turn` (0 looks to +y, grows towards +x), `pitch` (up above 0, on round in a looping) and
 * `roll`, in radians, each running on without jumps.
 */
import { atan, atan2, clamp, cos, length, sin, TAU } from './maths.js';
import { curveOf, plungeFrom } from './pieces.js';

const near = (a, to) => a - TAU * Math.floor((a - to) / TAU + 0.5);

/**
 * The angles of a place of a piece that says where up is. Past the upright, the way over the ground turns back under
 * the rails: then the slope goes on beyond a right angle and the direction stays, as in a looping.
 */
function twisted(up, { turn, pitch }, last) {
  if (Math.abs(turn - last.turn) > TAU / 4) [turn, pitch] = [near(turn + TAU / 2, last.turn), TAU / 2 - pitch];
  pitch = near(pitch, last.pitch);
  const [st, ct, sp, cp] = [sin(turn), cos(turn), sin(pitch), cos(pitch)];
  const aside = up[0] * ct - up[1] * st;
  const above = -up[0] * st * sp - up[1] * ct * sp + up[2] * cp;
  return { turn, pitch, roll: near(atan2(-aside, above), last.roll) };
}

/** The direction of a closed line at each of its samples, running on. */
function headings(x, y) {
  const n = x.length;
  const out = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const a = (i - 1 + n) % n;
    const b = (i + 1) % n;
    out[i] = near(atan2(x[b] - x[a], y[b] - y[a]), i ? out[i - 1] : 0);
  }
  return out;
}

/** The first drop made steep: down at once, and level along the foot until the plain way is as low. */
function steep({ n, step, h }, first) {
  let foot = first;
  while (foot < n - 1 && h[foot + 1] < h[foot] - 0.004) foot++;
  const curve = plungeFrom(h[first], h[foot]).slice();
  const last = curve[curve.length - 1];
  for (let g = last.g + 0.05; g < (foot - first) * step; g += 0.05) curve.push({ ...last, g });
  return curve;
}

/**
 * @param {{ n: number, step: number, x: Float64Array, y: Float64Array, h: Float64Array, bank: ArrayLike<number>, lift: { to: number } }} base
 * @param {import('./pieces.js').Piece[]} pieces by their place
 */
export function woven(base, pieces) {
  const { n, step, x, y, h, bank } = base;
  const turn = headings(x, y);
  const out = { x: [], y: [], h: [], turn: [], pitch: [], roll: [], from: [] };
  const places = [];
  /** The plain way at `s` tiles along it, and its side. */
  const at = (s) => {
    const k = clamp(s / step, 0, n - 1.001);
    const i = Math.floor(k);
    const f = k - i;
    const mix = (row) => row[i] + (row[i + 1] - row[i]) * f;
    const dx = x[i + 1] - x[i];
    const dy = y[i + 1] - y[i];
    const a = Math.max(0, i - 1);
    const b = Math.min(n - 1, i + 2);
    // the direction between the samples, so that a piece does not have the corners of its way
    const ux = (x[i + 1] - x[a]) * (1 - f) + (x[b] - x[i]) * f || dx;
    const uy = (y[i + 1] - y[a]) * (1 - f) + (y[b] - y[i]) * f || dy;
    const l = length(ux, uy) || 1;
    return { x: mix(x), y: mix(y), h: mix(h), turn: mix(turn), nx: uy / l, ny: -ux / l };
  };
  const plain = (i) => {
    const a = (i - 1 + n) % n;
    const b = (i + 1) % n;
    out.x.push(x[i]);
    out.y.push(y[i]);
    out.h.push(h[i]);
    out.turn.push(turn[i]);
    out.pitch.push(atan((h[b] - h[a]) / (length(x[b] - x[i], y[b] - y[i]) + length(x[i] - x[a], y[i] - y[a]))));
    out.roll.push(atan(bank[i]));
    out.from.push(i);
  };

  let i = 0;
  pieces.forEach((piece, index) => {
    const plunge = piece.kind === 'plunge';
    const first = plunge ? Math.floor(base.lift.to / step) : Math.max(i, Math.floor(piece.at / step + 0.5));
    while (i <= first) plain(i++);
    const from = first * step;
    const curve = plunge ? steep(base, first) : curveOf(piece.kind, piece.size, piece.count, piece.side);
    // where it is in the park
    const spots = curve.map((p) => {
      const way = at(from + p.g);
      // where up is, turned from the frame of the piece into the park
      const up = p.up && [p.up[1] * way.nx - p.up[0] * way.ny, p.up[0] * way.nx + p.up[1] * way.ny, p.up[2]];
      return { x: way.x + way.nx * p.l, y: way.y + way.ny * p.l, h: plunge ? p.z : way.h + p.z, turn: way.turn, up, p };
    });
    // the end of a piece may lie between two samples of the way: it goes on from the next one
    const end = Math.min(n - 1, Math.ceil((from + curve[curve.length - 1].g) / step + 0.35));
    const sums = [0];
    for (let k = 1; k < spots.length; k++) {
      const [a, b] = [spots[k - 1], spots[k]];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dh = b.h - a.h;
      sums.push(sums[k - 1] + Math.sqrt(dx * dx + dy * dy + dh * dh));
    }
    const long = sums[sums.length - 1];
    const count = Math.max(2, Math.floor(long / step + 0.5));
    const began = out.x.length - 1;
    let k = 0;
    let last = out.turn[out.turn.length - 1];
    let peak = began;
    for (let q = 1; q <= count; q++) {
      const s = long * q / count;
      while (k < spots.length - 2 && sums[k + 1] < s) k++;
      const f = (s - sums[k]) / (sums[k + 1] - sums[k] || 1);
      const [a, b] = [spots[k], spots[k + 1]];
      const mix = (u, v) => u + (v - u) * f;
      // a longer stretch gives the direction: two places so near each other shake
      const c = spots[Math.max(0, k - 2)];
      const d = spots[Math.min(spots.length - 1, k + 3)];
      const flat = length(d.x - c.x, d.y - c.y);
      const inLoop = a.p.loop !== null && b.p.loop !== null;
      const way = inLoop ? mix(a.turn, b.turn) : flat > 1e-6 ? atan2(d.x - c.x, d.y - c.y) : last;
      last = near(way, last);
      out.x.push(mix(a.x, b.x));
      out.y.push(mix(a.y, b.y));
      out.h.push(mix(a.h, b.h));
      let pitch = inLoop ? mix(a.p.loop, b.p.loop) : atan2(d.h - c.h, flat);
      let lean = mix(a.p.roll, b.p.roll);
      if (a.up && b.up) ({ turn: last, pitch, roll: lean } = twisted([mix(a.up[0], b.up[0]), mix(a.up[1], b.up[1]), mix(a.up[2], b.up[2])],
        { turn: last, pitch }, { turn: out.turn[out.turn.length - 1], pitch: out.pitch[out.pitch.length - 1], roll: out.roll[out.roll.length - 1] }));
      out.turn.push(last);
      out.pitch.push(pitch);
      out.roll.push(lean);
      out.from.push(-1);
      if (out.h[out.h.length - 1] > out.h[peak]) peak = out.h.length - 1;
    }
    places.push({ index, ...piece, from: began, to: out.x.length - 1, peak });
    i = Math.max(i, end);
    // a piece that went round leaves the direction some whole turns further on
    const gone = near(turn[i] ?? turn[n - 1], last) - (turn[i] ?? turn[n - 1]);
    if (gone) for (let q = i; q < n; q++) turn[q] += gone;
    // and a looping the slope
    const over = out.pitch[out.pitch.length - 1] > TAU / 2;
    if (over) out.pitch[out.pitch.length - 1] = TAU;
  });
  while (i < n) plain(i++);
  return { ...out, places };
}
