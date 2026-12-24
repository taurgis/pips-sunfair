/**
 * @file Rods and bands for `Painter.lines`: ribbons that turn their flat side to the child, with a line of ink round
 * them as round everything in the park. Places are [x, height, y] in tiles of the island.
 */

/** Towards the child: what moves along this stays where it is on the screen and comes nearer. */
export const VIEW = [0.6124, 0.5, 0.6124];
/** How far the colour lies before its ink. */
const NEAR = 0.035;
/** How much wider the ink is than the colour, to each side. */
const INK = 0.018;

export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/**
 * @param {ReturnType<typeof import('../gl/tris.js').createTris>} tris
 */
export function createBrush(tris) {
  /** Which way a ribbon is widened at each of its points, seen by the child. */
  const sides = (points) => points.map((p, i) => {
    const along = sub(points[Math.min(points.length - 1, i + 1)], points[Math.max(0, i - 1)]);
    const side = cross(along, VIEW);
    // along the eye itself there is no side: any one serves
    return Math.hypot(...side) > 1e-6 ? unit(side) : [1, 0, 0];
  });

  function band(points, half, hex, side, nudge, normal) {
    for (let i = 0; i + 1 < points.length; i++) {
      const p = add(points[i], VIEW, nudge);
      const q = add(points[i + 1], VIEW, nudge);
      const [a, b] = [side[i], side[i + 1]];
      tris.quad(p, p, q, q, hex, normal, [
        [a[0] * half, a[1] * half, a[2] * half], [-a[0] * half, -a[1] * half, -a[2] * half],
        [-b[0] * half, -b[1] * half, -b[2] * half], [b[0] * half, b[1] * half, b[2] * half],
      ]);
    }
  }

  return {
    tris,
    /**
     * A rod along `points`, `half` thick to each side. `ink`: the colour of its line, none for what needs none.
     * @param {number[][]} points
     */
    rod(points, half, hex, ink, normal = [0.2, 1, 0.3]) {
      const side = sides(points);
      if (ink) band(points, half + INK, ink, side, 0, normal);
      band(points, half, hex, side, ink ? NEAR : 0, normal);
    },
    /** A flat face with its corners in order. */
    face(a, b, c, d, hex, normal = [0, 1, 0]) {
      tris.quad(a, b, c, d, hex, normal);
    },
  };
}
