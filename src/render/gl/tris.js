/**
 * @file Triangles for `Painter.lines`: for each corner the place [x, height, y], an offset that is drawn larger far out,
 * a colour and the direction it faces.
 */

const colours = new Map();
function rgb(hex) {
  let known = colours.get(hex);
  if (!known) colours.set(hex, (known = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)));
  return known;
}

const UP = [0, 1, 0];
const NONE = [0, 0, 0];

export function createTris() {
  const out = [];
  /** A four-cornered face. `offs`: an offset for each corner. */
  function quad(a, b, c, d, hex, normal = UP, offs = null) {
    const colour = rgb(hex);
    const corners = [a, b, c, d];
    for (const i of [0, 1, 2, 0, 2, 3]) out.push(...corners[i], ...(offs ? offs[i] : NONE), ...colour, ...normal);
  }
  return {
    quad,
    /** A box along [ux, uy] with its middle at [x, y]: top, two long sides and two ends; no underside. */
    box([x, y], [ux, uy], long, wide, low, high, hex) {
      const at = (a, b, h) => [x + ux * a - uy * b, h, y + uy * a + ux * b];
      const [l, w] = [long / 2, wide / 2];
      quad(at(-l, -w, high), at(l, -w, high), at(l, w, high), at(-l, w, high), hex);
      for (const s of [-1, 1]) {
        quad(at(-l, s * w, low), at(l, s * w, low), at(l, s * w, high), at(-l, s * w, high), hex, [-uy * s, 0, ux * s]);
        quad(at(s * l, -w, low), at(s * l, w, low), at(s * l, w, high), at(s * l, -w, high), hex, [ux * s, 0, uy * s]);
      }
    },
    get count() {
      return out.length / 36;
    },
    data: () => new Float32Array(out),
  };
}
