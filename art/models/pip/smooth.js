/**
 * @file Straight borders between the colours of a shape that is seen from close by. The bake gives each triangle one
 * colour, that of most of its corners, so a border between two colours runs along the sides of the triangles, in teeth.
 * Here a triangle with two colours is cut through the middle of its sides, where the border lies on the smooth figure.
 */

/** So much the colours of two corners differ (in sRGB, summed) before there is a border between them. */
const BORDER = 0.14;

const shown = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
const differ = (a, b) => [0, 1, 2].reduce((sum, k) => sum + Math.abs(shown(a.colour[k]) - shown(b.colour[k])), 0) > BORDER;

const between = (...corners) => {
  const mean = (name) => [0, 1, 2].map((k) => corners.reduce((sum, c) => sum + c[name][k], 0) / corners.length);
  const normal = mean('normal');
  const long = Math.hypot(...normal) || 1;
  return { position: mean('position'), normal: normal.map((v) => v / long), colour: mean('colour') };
};

/**
 * The triangles that a triangle of three corners becomes, each with all its corners in one colour.
 * @param {{ position: number[], normal: number[], colour: number[] }[]} corners in the order of its winding
 * @returns {{ position: number[], normal: number[], colour: number[] }[][]}
 */
export function cut(corners) {
  const [a, b, c] = corners;
  const borders = [differ(a, b), differ(b, c), differ(c, a)];
  if (!borders.some(Boolean)) return [corners];
  const painted = (colour, ...three) => three.map((corner) => ({ ...corner, colour }));
  // Two colours: the corner that stands alone comes first.
  const alone = [0, 1, 2].find((i) => differ(corners[i], corners[(i + 1) % 3]) && differ(corners[i], corners[(i + 2) % 3])
    && !differ(corners[(i + 1) % 3], corners[(i + 2) % 3]));
  if (alone !== undefined) {
    const [one, two, three] = [0, 1, 2].map((k) => corners[(alone + k) % 3]);
    const near = between(one, two);
    const far = between(three, one);
    return [
      painted(one.colour, one, near, far),
      painted(two.colour, near, two, three),
      painted(two.colour, near, three, far),
    ];
  }
  const middle = between(a, b, c);
  return corners.flatMap((corner, i) => [
    painted(corner.colour, corner, between(corner, corners[(i + 1) % 3]), middle),
    painted(corner.colour, corner, middle, between(corners[(i + 2) % 3], corner)),
  ]);
}
