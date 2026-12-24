/**
 * @file The bench: wooden slats on two iron ends with curls, a back that leans a little and a footboard. It stands at
 * the side of its tile that is on the path, and whoever sits there looks at the path (core/day/benches.js). One picture
 * for each side the path can be on: `e` below (+y), `w1` right (+x), `w2` above (-y), `w3` left (-x).
 */
import { both, box, donut, footPoint, group, mesh, nub, rod, seat, topPoint } from '../../kit/index.js';

/** Where the two sit: `aside` of the middle, `ahead` of the middle of the tile, `up` over the ground. */
const BENCH = Object.freeze({ aside: 0.25, ahead: 0.25, up: 0.075 });
const WOOD = '#c78d5c';
const PALE = '#d9a373';
const IRON = '#3d5a80';

/** A slat along the whole bench. */
const slat = (colour, y, z, deep, tall = 0.026) => box(0.86, tall, deep, 0.008, colour, [0, y, z]);

/** One end: two legs, a curl for an arm rest and the post that holds the back. */
const end = (x) => [
  rod([[x, 0, 0.11], [x, BENCH.up - 0.02, 0.09]], 0.018, IRON, 4),
  rod([[x, 0, -0.13], [x, BENCH.up, -0.1], [x, BENCH.up + 0.22, -0.155]], 0.018, IRON, 8),
  rod([[x, BENCH.up - 0.015, -0.1], [x, BENCH.up - 0.015, 0.1]], 0.016, IRON, 4),
  rod([[x, BENCH.up + 0.085, -0.12], [x, BENCH.up + 0.09, 0.07], [x, BENCH.up, 0.09]], 0.014, IRON, 8),
  donut(0.026, 0.012, IRON, [x, BENCH.up + 0.066, 0.074], [0, Math.PI / 2, 0], Math.PI * 2, 14),
  nub([x, 0.012, 0.115], [0.026, 0.012, 0.03], IRON),
  nub([x, 0.012, -0.135], [0.026, 0.012, 0.03], IRON),
];

/** The bench round the middle of its two seats, facing +z. */
function parts() {
  const top = BENCH.up - 0.013;
  return [
    slat(WOOD, top, -0.065, 0.062),
    slat(PALE, top, 0.005, 0.062),
    slat(WOOD, top, 0.075, 0.062),
    // the back, two slats that lean back
    box(0.86, 0.062, 0.022, 0.008, PALE).rotateX(-0.24).translate(0, BENCH.up + 0.09, -0.127),
    box(0.86, 0.062, 0.022, 0.008, WOOD).rotateX(-0.24).translate(0, BENCH.up + 0.175, -0.148),
    ...both((s) => end(0.43 * s)),
    ...end(0),
    // the footboard, just under the soles
    slat('#8a5a34', BENCH.up + 0.004, 0.16, 0.07, 0.018),
    ...[-0.43, 0, 0.43].flatMap((x) => [rod([[x, 0, 0.17], [x, BENCH.up, 0.17]], 0.012, IRON, 3)]),
  ];
}

/** The bench turned `turn` of the way round its tile, with its two seats. */
function facing(turn) {
  const bench = group(mesh(parts()), ...[-BENCH.aside, BENCH.aside].map((x) => seat(x, BENCH.up, 0)));
  bench.position.z = BENCH.ahead;
  const round = group(bench);
  round.rotation.y = turn * Math.PI * 2;
  return group(round, topPoint(0, BENCH.up + 0.22, 0, 0.1), footPoint(Math.sin(turn * Math.PI * 2) * 0.22, Math.cos(turn * Math.PI * 2) * 0.22));
}

export default {
  name: 'bench',
  set: 'common',
  frames: { e: () => facing(0), w1: () => facing(0.25), w2: () => facing(0.5), w3: () => facing(0.75) },
  shapes: { e: () => facing(0) },
};
