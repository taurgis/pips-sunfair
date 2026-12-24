/** Questions about a shape of triangles, nine numbers each, for the tests of what may not go through what. */

/** How often the closed surfaces of `t` go round the point p: 0 outside, 1 or more inside. */
export function winding(t, p) {
  let sum = 0;
  for (let i = 0; i < t.length; i += 9) {
    const [a, b, c] = [0, 3, 6].map((k) => [t[i + k] - p[0], t[i + k + 1] - p[1], t[i + k + 2] - p[2]]);
    const [la, lb, lc] = [a, b, c].map((v) => Math.hypot(...v));
    const det = a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
    const dots = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
    sum += Math.atan2(det, la * lb * lc + dots(a, b) * lc + dots(b, c) * la + dots(c, a) * lb);
  }
  return sum / (2 * Math.PI);
}

/** The box round a shape. */
export function bounds(t) {
  const low = [Infinity, Infinity, Infinity];
  const high = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < t.length; i++) {
    low[i % 3] = Math.min(low[i % 3], t[i]);
    high[i % 3] = Math.max(high[i % 3], t[i]);
  }
  return { low, high };
}
