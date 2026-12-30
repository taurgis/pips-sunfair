/** @file Where one thing goes through another, by the triangles of their shapes. Pure numbers. */

/** Where the line from `p` to `q` goes through the triangle `t` (nine numbers), or null. */
function pierced(p, q, t) {
  const [ax, ay, az] = t;
  const ux = t[3] - ax, uy = t[4] - ay, uz = t[5] - az, vx = t[6] - ax, vy = t[7] - ay, vz = t[8] - az;
  const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2];
  const hx = dy * vz - dz * vy, hy = dz * vx - dx * vz, hz = dx * vy - dy * vx;
  const det = ux * hx + uy * hy + uz * hz;
  if (Math.abs(det) < 1e-12) return null;
  const sx = p[0] - ax, sy = p[1] - ay, sz = p[2] - az;
  const u = (sx * hx + sy * hy + sz * hz) / det;
  if (u < 0 || u > 1) return null;
  const gx = sy * uz - sz * uy, gy = sz * ux - sx * uz, gz = sx * uy - sy * ux;
  const v = (dx * gx + dy * gy + dz * gz) / det;
  if (v < 0 || u + v > 1) return null;
  const k = (vx * gx + vy * gy + vz * gz) / det;
  return k < 0 || k > 1 ? null : [p[0] + dx * k, p[1] + dy * k, p[2] + dz * k];
}

const corner = (t, i) => [t[i * 3], t[i * 3 + 1], t[i * 3 + 2]];

/** The box round a triangle. */
export function boxOf(t) {
  const box = [];
  for (let k = 0; k < 3; k++) box.push(Math.min(t[k], t[k + 3], t[k + 6]), Math.max(t[k], t[k + 3], t[k + 6]));
  return box;
}

export const apart = (a, b) => a[0] > b[1] || b[0] > a[1] || a[2] > b[3] || b[2] > a[3] || a[4] > b[5] || b[4] > a[5];

/** The points where the triangles `a` and `b` go through each other. @returns {number[][]} */
export function crossing(a, b) {
  const out = [];
  for (let i = 0; i < 3; i++) {
    const one = pierced(corner(a, i), corner(a, (i + 1) % 3), b);
    const other = pierced(corner(b, i), corner(b, (i + 1) % 3), a);
    if (one) out.push(one);
    if (other) out.push(other);
  }
  return out;
}
