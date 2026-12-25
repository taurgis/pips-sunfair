/**
 * @file Rods and bands for `Painter.lines`: ribbons that turn their flat side to the child, with a line of ink round
 * them as round everything in the park. Places are [x, height, y] in tiles of the island.
 */

/** Towards the child: what moves along this stays where it is on the screen and comes nearer. */
export const VIEW = [0.6124, 0.5, 0.6124];
/** And towards the child when the view is turned by none, two, one and three quarters. */
export const EYES = [VIEW, [-VIEW[0], VIEW[1], -VIEW[2]], [VIEW[2], VIEW[1], -VIEW[0]], [-VIEW[2], VIEW[1], VIEW[0]]];
/** From about this steep on a rod is a post, which has to be whole from all four sides. */
const STEEP = 0.7;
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
  /** Which way a ribbon is widened at each of its points, seen by the child from `eye`. */
  const sides = (points, eye) => points.map((p, i) => {
    const along = sub(points[Math.min(points.length - 1, i + 1)], points[Math.max(0, i - 1)]);
    const side = cross(along, eye);
    // along the eye itself there is no side: any one serves
    return Math.hypot(...side) > 1e-6 ? unit(side) : [1, 0, 0];
  });

  function band(points, half, hex, side, eye, nudge, normal) {
    for (let i = 0; i + 1 < points.length; i++) {
      const p = add(points[i], eye, nudge);
      const q = add(points[i + 1], eye, nudge);
      const [a, b] = [side[i], side[i + 1]];
      tris.quad(p, p, q, q, hex, normal, [
        [a[0] * half, a[1] * half, a[2] * half], [-a[0] * half, -a[1] * half, -a[2] * half],
        [-b[0] * half, -b[1] * half, -b[2] * half], [b[0] * half, b[1] * half, b[2] * half],
      ]);
    }
  }

  /** One ribbon that faces `eye`, and its colour once before its ink for each of `seen`. */
  function ribbon(points, half, hex, ink, normal, eye, seen) {
    const side = sides(points, eye);
    if (ink) band(points, half + INK, ink, side, eye, 0, normal);
    for (const from of seen) band(points, half, hex, side, from, ink ? NEAR : 0, normal);
  }

  /** A rod of one piece that stands: every post is one, and no rail. */
  const isPost = (points) => {
    if (points.length !== 2) return false;
    const [x, y, z] = sub(points[1], points[0]);
    return Math.abs(y) > STEEP * Math.hypot(x, y, z);
  };

  return {
    tris,
    /**
     * A rod along `points`, `half` thick to each side. `ink`: the colour of its line, none for what needs none. A post is
     * two ribbons across each other: one is seen from its face from the front and the back, one from the two sides.
     * So is what is asked for `round`: the rails where they go upside down or round and round.
     * @param {number[][]} points
     */
    rod(points, half, hex, ink, normal = [0.2, 1, 0.3], round = false) {
      const [front, back, right, left] = EYES;
      if (!round && !isPost(points)) {
        ribbon(points, half, hex, ink, normal, front, [front]);
        return;
      }
      ribbon(points, half, hex, ink, normal, front, ink ? [front, back] : [front]);
      ribbon(points, half, hex, ink, normal, right, ink ? [right, left] : [right]);
    },
    /** A flat face with its corners in order. */
    face(a, b, c, d, hex, normal = [0, 1, 0]) {
      tris.quad(a, b, c, d, hex, normal);
    },
  };
}
