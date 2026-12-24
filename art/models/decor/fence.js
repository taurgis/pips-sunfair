/**
 * @file A picket fence, so that fences make rows that close. `e` runs along x, `n` along y; `ne`, `se`, `sw` and `nw` turn
 * the corner between those two sides (north is -y, east +x), and `x` is where three or four meet. Every side reaches the
 * edge of the tile, so a fence also ends against a path.
 */
import { box, cone, footPoint, group, mesh, nub, postPoint, rim, role } from '../../kit/index.js';

const WHITE = role('post');
/** The way of each side from the middle: along x and y. */
const WAYS = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };

/** Half a tile of fence, from the middle to one side. The pickets stand to the south or east of their rails. */
function arm(side) {
  const [dx, dz] = WAYS[side];
  const across = dx ? 0 : 1;
  const place = (along, y, off) => (across ? [off, y, along * dz] : [along * dx, y, off]);
  const pickets = [0.083, 0.25, 0.417].flatMap((t) => {
    const top = cone(0.064, 0.08, WHITE, [0, 0, 0], 4).rotateY(Math.PI / 4).scale(1, 1, 0.45).rotateY(across * Math.PI / 2);
    const [x, , z] = place(t, 0, 0.02);
    return [box(across ? 0.045 : 0.085, 0.4, across ? 0.085 : 0.045, 0.012, WHITE, [x, 0.21, z]), top.translate(x, 0.45, z)];
  });
  const rails = [0.14, 0.32].map((y) => box(across ? 0.04 : 0.5, 0.045, across ? 0.5 : 0.04, 0.008, role('post', 'dark'), place(0.25, y, -0.015)));
  return [...rails, ...pickets];
}

/** A thicker post where the fence turns or meets another. */
const corner = () => [box(0.11, 0.47, 0.11, 0.02, WHITE, [0, 0.235, 0]), nub([0, 0.49, 0], [0.055, 0.045, 0.055], role('trim'))];
const piece = (sides, post) => () => group(mesh([...[...sides].flatMap(arm), ...(post ? corner() : [])]));

const frames = {
  e: () =>
    group(piece('we')(), rim([[-0.42, 0.46, 0.04], [0, 0.46, 0.04], [0.42, 0.46, 0.04]]), postPoint(-0.42, 0.46, 0), footPoint(0.25, 0)),
  n: piece('ns'),
  ne: piece('ne', true),
  se: piece('se', true),
  sw: piece('sw', true),
  nw: piece('nw', true),
  x: piece('nesw', true),
};

export default { name: 'fence', set: 'common', frames, shapes: frames };
