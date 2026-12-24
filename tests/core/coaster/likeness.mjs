/** How much a track looks like the line it was drawn from, seen from above. */
import { cleanStroke } from '../../../src/core/coaster/stroke.js';
import { SHORTEST_STROKE } from '../../../src/core/coaster/rules.js';

const EACH = 0.5; // tiles between two places that are measured

/** The closed line through `points`, as places about `EACH` apart. */
function places(points) {
  const out = [];
  for (let i = 0; i < points.length; i++) {
    const [ax, ay] = points[i];
    const [bx, by] = points[(i + 1) % points.length];
    const steps = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / EACH));
    for (let k = 0; k < steps; k++) out.push([ax + (bx - ax) * k / steps, ay + (by - ay) * k / steps]);
  }
  return out;
}

/** How often a closed line runs over itself: two stretches of it, far apart along it, that cut. */
export function crossingsOf(line) {
  const n = line.length;
  const side = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
  const found = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 8; j < n; j++) {
      if (n - (j - i) < 8) continue;
      const [a, b, c, d] = [line[i], line[(i + 1) % n], line[j], line[(j + 1) % n]];
      if (side(a, b, c) * side(a, b, d) >= 0 || side(c, d, a) * side(c, d, b) >= 0) continue;
      // cuts that lie together are one crossing
      if (!found.some(([x, y]) => Math.hypot(x - a[0], y - a[1]) < 2.5)) found.push(a);
    }
  }
  return found.length;
}

/**
 * The distance from every place of the drawn line, where it lies on open ground, to the nearest rail.
 * Also how often each of the two crosses itself.
 */
export function likeness(stroke, track, site) {
  const line = places(cleanStroke(stroke, site, SHORTEST_STROKE));
  const rail = Array.from({ length: track.n }, (_, i) => [track.x[i], track.y[i]]);
  const far = stroke.length > 1 ? places(stroke.map(([x, y]) => [x, y]))
    .filter(([x, y]) => site.open(Math.floor(x), Math.floor(y)))
    .map(([x, y]) => Math.min(...rail.map(([u, v]) => Math.hypot(u - x, v - y)))) : [];
  return { far, drawn: crossingsOf(line), kept: crossingsOf(places(rail)) };
}
