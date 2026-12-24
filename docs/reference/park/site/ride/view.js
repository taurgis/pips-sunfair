// One camera for both worlds. With p = 0 it is the slanted view of the pixel park, to the pixel; with p = 1 / distance it is an eye in the park.
// In between it goes over without a cut: first the depth comes in, then it turns behind the train and sinks to the seat.
export const K = 45.2548, ISO = { yaw: -Math.PI * 0.75, pitch: -Math.PI / 6 }; const D1 = 1.2;
const mix = (a, b, f) => a + (b - a) * f, ease = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * x * (x * (x * 6 - 15) + 10); }; export { ease };
export const seatFov = (w, h) => (w >= h ? 62 : 74) * Math.PI / 180;
/** e: 0 in the pixel park, 1 in the seat. on: the point the pixel park looks at (the train). half: half the height of the picture in tiles, at the pixel park. bump: how much steeper it looks down on the way. */
export function between(e, on, seat, half, fov, bump = 0.16) {
  const f1 = Math.tan(fov / 2), sl = Math.cos(seat.pitch); const T = [seat.x + Math.sin(seat.yaw) * sl * D1, seat.y + Math.sin(seat.pitch) * D1, seat.z + Math.cos(seat.yaw) * sl * D1];
  const a = ease(e), turn = ease(e * 1.08 - 0.04), fall = ease(e * 1.35 - 0.35); // it stays high until it is behind the train
  const c = [mix(on.x, T[0], a), mix(on.y, T[1], a), mix(on.z, T[2], a)]; let dy = seat.yaw - ISO.yaw; dy -= Math.round(dy / (2 * Math.PI)) * 2 * Math.PI; const yaw = ISO.yaw + dy * turn, pitch = mix(ISO.pitch - Math.sin(Math.min(1, e * 1.2) * Math.PI) * bump, seat.pitch, fall);
  const h = Math.exp(mix(Math.log(half), Math.log(D1 * f1), a)); const p = Math.tan(fov * a / 2) / h; return camera(c, yaw, pitch, h, p); }
export function camera(c, yaw, pitch, h, p) { const cp = Math.cos(pitch), sp = Math.sin(pitch), cy = Math.cos(yaw), sy = Math.sin(yaw); const F = [sy * cp, sp, cy * cp], R = [-cy, 0, sy], U = [-sp * sy, cp, -sp * cy]; const eye = p > 1e-4 ? [0, 1, 2].map((i) => c[i] - F[i] / p) : null; return { c, F, R, U, h, p, yaw, pitch, eye }; }
/** The matrix, column by column. w, h: half the picture in tiles at the point looked at, ox, oy: how far that point is from the middle (-1 to 1). */
export function matrix(v, sx, sy, ox, oy, near, far) { const { c, F, R, U, p } = v; const A = (2 + p * (near + far)) / (far - near), B = 1 + p * far - A * far; const row = (d, k, o) => [d[0] * k + F[0] * p * o, d[1] * k + F[1] * p * o, d[2] * k + F[2] * p * o]; const X = row(R, sx, ox), Y = row(U, sy, oy), Z = F.map((x) => x * A), W = F.map((x) => x * p); const dot = (a) => -(a[0] * c[0] + a[1] * c[1] + a[2] * c[2]); return { m: new Float32Array([X[0], Y[0], Z[0], W[0], X[1], Y[1], Z[1], W[1], X[2], Y[2], Z[2], W[2], dot(X) + ox, dot(Y) + oy, dot(Z) + B, dot(W) + 1]), A, B }; }
