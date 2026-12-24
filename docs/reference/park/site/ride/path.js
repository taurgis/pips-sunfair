// The way of the seat: where the car is and which way you look, for every second of the round. No DOM, no drawing.
// Everything is known before leaving, so the look can be smoothed over the time to come as well: no jerk, and never a crooked horizon.
const TAU = Math.PI * 2, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const DT = 1 / 30;
export function seatPath(tr) {
  const { p, h, n, time, total, step } = tr;
  // the round track without corners: each point a bit of its neighbours
  const at = (s) => { s = ((s % n) + n) % n; const i = Math.floor(s), f = s - i; const w = [(1 - f) ** 3 / 6, (3 * f ** 3 - 6 * f * f + 4) / 6, (-3 * f ** 3 + 3 * f * f + 3 * f + 1) / 6, f ** 3 / 6]; const o = [0, 0, 0]; for (let k = 0; k < 4; k++) { const j = (i + k - 1 + n) % n; o[0] += p[j][0] * w[k]; o[1] += h[j] * w[k]; o[2] += p[j][1] * w[k]; } return o; };
  const M = Math.ceil(total / DT); const raw = new Float64Array(M + 1); { let i = 0; for (let k = 0; k <= M; k++) { const t = Math.min(total - 1e-6, k * total / M); while (time[i + 1] <= t) i++; raw[k] = i + (t - time[i]) / Math.max(1e-6, time[i + 1] - time[i]); } raw[M] = n; }
  /** Along a list that goes round: the mean of a bit of time on both sides. turn: what one round adds. */
  const smooth = (a, sec, turn = 0) => { let q = a; for (let r = 0; r < 3; r++) { const w = Math.max(1, Math.round(sec / DT / 3)), o = new Float64Array(M + 1); let sum = 0; const v = (k) => (k < 0 ? q[k + M] - turn : k > M ? q[k - M] + turn : q[k]); for (let k = -w; k <= w; k++) sum += v(k); for (let k = 0; k <= M; k++) { o[k] = sum / (2 * w + 1); sum += v(k + w + 1) - v(k - w); } q = o; } return q; };
  const S = smooth(raw, 0.35, n); // the pace: no sudden faster or slower
  // Start and end keep their place: the train stands exactly where the pixel park has it.
  for (let k = 0; k <= M; k++) { const e = Math.min(k, M - k) * DT; const f = clamp(e / 1.2, 0, 1); S[k] = raw[k] + (S[k] - raw[k]) * f * f * (3 - 2 * f); }
  const read = (a, sec) => { const x = clamp(sec / total, 0, 1) * M, i = Math.min(M - 1, Math.floor(x)); return a[i] + (a[i + 1] - a[i]) * (x - i); };
  const yaw = new Float64Array(M + 1), pit = new Float64Array(M + 1); let last = null;
  for (let k = 0; k <= M; k++) { const s = S[k] + tr.s0; const a = at(s + 0.4 / step), b = at(s + 2.6 / step), c = at(s - 0.6 / step), d = at(s + 1.2 / step); let y = Math.atan2(b[0] - a[0], b[2] - a[2]); if (last !== null) y += Math.round((last - y) / TAU) * TAU; last = yaw[k] = y; pit[k] = Math.atan2(d[1] - c[1], Math.hypot(d[0] - c[0], d[2] - c[2])); }
  const turn = Math.round((yaw[M] - yaw[0]) / TAU) * TAU; const Y = smooth(yaw, 1.7, turn), T = smooth(pit, 0.7), G = smooth(pit, 1.3);
  /** The car `back` tiles behind the first one: its place, which way it points and how steep it stands. */
  const car = (sec, back = 0) => { const s = read(S, sec) + tr.s0 - back / step; const a = at(s - 0.25 / step), b = at(s + 0.25 / step), q = at(s); return { x: q[0], y: q[1] + 0.02, z: q[2], yaw: Math.atan2(b[0] - a[0], b[2] - a[2]), pitch: Math.atan2(b[1] - a[1], Math.hypot(b[0] - a[0], b[2] - a[2])) }; };
  /** Where you look: more level than the track is, so going up you look out over the park and not at the sky. */
  const look = (sec) => { const t = read(G, sec); return { yaw: read(Y, sec), pitch: clamp(t > 0 ? t * 0.22 : t * 0.62, -0.5, 0.14) - 0.10 }; };
  /** The eyes, just behind and above the seat. */
  const seat = (sec) => { const c = car(sec), l = look(sec), t = read(T, sec); const cp = Math.cos(t), sp = Math.sin(t); /* going down it leans along with the car; going up it stays high and moves back, so the nose of the car does not fill the view */ const f = t > 0 ? -0.44 - sp * 0.24 : -0.44 * cp - 0.79 * sp * 0.35, y = t > 0 ? 0.79 - sp * 0.05 : -0.44 * sp + 0.79 * cp, side = 0.11 - Math.max(0, sp) * 0.3; /* going up it moves over towards Pip, so he stays in the picture */ /* on the right hand seat: Pip sits on the left */ return { x: c.x + Math.sin(c.yaw) * f - Math.cos(c.yaw) * side, y: c.y + y, z: c.z + Math.cos(c.yaw) * f + Math.sin(c.yaw) * side, yaw: l.yaw, pitch: l.pitch }; };
  return { total, car, look, seat, at };
}
