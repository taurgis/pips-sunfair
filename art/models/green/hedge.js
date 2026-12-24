/**
 * @file A clipped hedge: a square block with a flat top, so that hedges make rows that close. `e` runs along x, `n` along y;
 * `ne`, `se`, `sw` and `nw` turn the corner between those two sides (north is -y, east +x), and `x` is where three or four meet.
 */
import { box, group, mesh, rim, role } from '../../kit/index.js';
import { dot, jitter, seeded } from './leaf.js';

/** The way of each side from the middle: along x and y. */
const WAYS = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };
const WIDE = 0.34;

/** Half a tile of hedge, from the middle to one side, with small leaves on top and on both flanks, as a real hedge is rough. */
function arm(side, rnd) {
  const [dx, dz] = WAYS[side];
  const across = dx ? 0 : 1;
  const place = (along, y, off) => (across ? [off, y, along * dz] : [along * dx, y, off]);
  const flat = (a, b, c) => (across ? [c, b, a] : [a, b, c]);
  const out = [box(...flat(0.49, 0.54, WIDE), 0.05, role('leaf', 'dark'), place(0.245, 0.27, 0))];
  for (let i = 0; i < 5; i++) {
    const t = 0.04 + i * 0.095;
    for (let k = 0; k < 4; k++) {
      const top = place(t + jitter(rnd, 0.03), 0.535 + jitter(rnd, 0.015), -0.13 + k * 0.087);
      out.push(dot(top, [0.052, 0.03, 0.052], role('leaf', k < 2 ? 'light' : 'base')));
    }
    for (let k = 0; k < 4; k++) {
      for (const s of [1, -1]) {
        const flank = place(t + jitter(rnd, 0.035), 0.09 + k * 0.125 + jitter(rnd, 0.03), (WIDE / 2 + 0.01) * s);
        out.push(dot(flank, flat(0.05, 0.05, 0.028), role('leaf', k < 2 ? 'dark' : 'base')));
      }
    }
  }
  return out;
}

/** The block in the middle, where two arms meet. */
const middle = () => [box(WIDE, 0.54, WIDE, 0.05, role('leaf', 'dark'), [0, 0.27, 0]), dot([0, 0.55, 0], [0.11, 0.04, 0.11], role('leaf', 'light'))];
const piece = (sides) => () => {
  const rnd = seeded(4);
  return group(mesh([...middle(), ...[...sides].flatMap((side) => arm(side, rnd))]));
};

const frames = {
  e: () => group(piece('we')(), rim([[-0.45, 0.56, 0.12], [0, 0.56, 0.16], [0.45, 0.56, 0.12]])),
  n: piece('ns'),
  ne: piece('ne'),
  se: piece('se'),
  sw: piece('sw'),
  nw: piece('nw'),
  x: piece('nesw'),
};

export default { name: 'hedge', set: 'common', frames, shapes: frames };
