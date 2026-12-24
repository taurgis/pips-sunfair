/**
 * @file The shortest way from one place and heading to another with bends of one radius: a bend, a straight, a bend.
 * A positive curvature turns a heading (x, y) towards (-y, x).
 */
import { TAU, atan2, cos, length, sin, turnOf } from './maths.js';

/** The pose after `len` tiles with curvature `k`. A pose is { x, y, a }: a place and the angle of the heading. */
function move({ x, y, a }, k, len) {
  if (!k) return { x: x + cos(a) * len, y: y + sin(a) * len, a };
  const b = a + k * len;
  return { x: x + (sin(b) - sin(a)) / k, y: y - (cos(b) - cos(a)) / k, a: b };
}

const arc = (angle) => {
  const t = turnOf(angle);
  return t > TAU - 0.02 ? 0 : t;
};

/** All ways of the form bend, straight, bend, shortest first. Each is a list of { k, len }. */
export function paths(from, to, radius) {
  const out = [];
  for (const [s1, s2] of [[1, 1], [-1, -1], [1, -1], [-1, 1]]) {
    const dx = to.x - s2 * radius * sin(to.a) - (from.x - s1 * radius * sin(from.a));
    const dy = to.y + s2 * radius * cos(to.a) - (from.y + s1 * radius * cos(from.a));
    const apart = length(dx, dy);
    let heading = atan2(dy, dx);
    let straight = apart;
    if (s1 !== s2) {
      if (apart < 2 * radius) continue;
      straight = Math.sqrt(apart * apart - 4 * radius * radius);
      heading += s1 * atan2(2 * radius, straight);
    }
    const first = arc(s1 * (heading - from.a)) * radius;
    const last = arc(s2 * (to.a - heading)) * radius;
    out.push({ parts: [{ k: s1 / radius, len: first }, { k: 0, len: straight }, { k: s2 / radius, len: last }], len: first + straight + last });
  }
  return out.sort((a, b) => a.len - b.len);
}

/** The places along a way, about `step` apart, without the start. Gives { points, end }. */
export function walkAlong(from, parts, step) {
  const points = [];
  let pose = from;
  for (const { k, len } of parts) {
    if (len <= 1e-6) continue;
    const count = Math.max(1, Math.floor(len / step + 0.999));
    for (let i = 1; i <= count; i++) {
      const p = move(pose, k, len * i / count);
      points.push([p.x, p.y]);
    }
    pose = move(pose, k, len);
  }
  return { points, end: pose };
}
