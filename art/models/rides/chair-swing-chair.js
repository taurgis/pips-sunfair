/**
 * @file A chair of the chair swing (docs/rides/chair-swing.md), with its chains: its own point is the hook, under
 * which it hangs and leans. It looks to +z; away from the middle of the ride is -x. A bucket seat on four thin
 * chains, two at each side, that come together and go up to two hooks, and a lamp under it. `open` has no bar in
 * front, for who climbs in. Flat faces, all of them kept: eight of these move at once.
 */
import { glowing, group, mesh, role } from '../../kit/index.js';
import { HOOKS, SEAT } from '../../../src/render/rides/chair-swing.js';
import { barOf, facesOf, gemOf } from './faces.js';

const BULB = glowing('#ffe06b');
const CHAIN = '#cddae6';
/** The seat under the hook, the meeting of the chains above it, and the bar in front. */
export const CHAIR = Object.freeze({ seat: -HOOKS.chain, join: -0.62, bar: -HOOKS.chain + 0.15 });

/** A flat board with both its sides: `quad` in order round it, `out` the way of the first side. */
const board = (quad, out, colour, inside = colour) => [
  facesOf([[quad, out]], colour), facesOf([[quad, out.map((v) => -v)]], inside),
];

function bucket(colour) {
  const { half, deep, back: rear } = SEAT;
  const top = CHAIR.seat;
  const under = top - 0.045;
  const x = half - 0.015;
  const high = top + 0.25;
  const back = [[-x, under, -rear], [x, under, -rear], [x, high, -rear - 0.025], [-x, high, -rear - 0.025]];
  // A side that rises forward and carries the bar.
  const arm = (s) => [[s * x, top, -rear], [s * x, top, deep * 0.7], [s * x, CHAIR.bar, SEAT.back], [s * x, top + 0.11, -rear - 0.012]];
  return [
    ...board([[-x, top, -rear], [x, top, -rear], [x, top, deep], [-x, top, deep]], [0, 1, 0], colour),
    facesOf([[[[-x, under, deep], [x, under, deep], [x, top, deep], [-x, top, deep]], [0, 0, 1]]], role('post')),
    facesOf([[[[-x, under, -rear], [-x, under, deep], [-x, top, deep], [-x, top, -rear]], [-1, 0, 0]],
      [[[x, under, -rear], [x, under, deep], [x, top, deep], [x, top, -rear]], [1, 0, 0]]], colour),
    ...board(back, [0, 0, -1], colour),
    ...board(arm(-1), [-1, 0, 0], colour), ...board(arm(1), [1, 0, 0], colour),
    barOf([-x, high, -rear - 0.025], [x, high, -rear - 0.025], 0.022, 4, role('post')),
  ];
}

/** Two thin chains from the seat that meet, and one from there to the hook. */
function chains() {
  return [-1, 1].flatMap((s) => {
    const x = s * SEAT.half;
    const join = [x, CHAIR.join, -0.02];
    return [
      barOf([x, CHAIR.seat - 0.02, SEAT.deep - 0.02], join, 0.006, 3, CHAIN),
      barOf([x, CHAIR.seat - 0.02, -SEAT.back + 0.01], join, 0.006, 3, CHAIN),
      barOf(join, [s * SEAT.half * 0.75, 0, 0], 0.006, 3, CHAIN),
    ];
  });
}

const chair = (colour, shut) => () => group(mesh([
  ...bucket(colour), ...chains(),
  ...(shut ? [barOf([-SEAT.half, CHAIR.bar, SEAT.back], [SEAT.half, CHAIR.bar, SEAT.back], 0.014, 4, role('trim'))] : []),
  gemOf([0, CHAIR.seat - 0.09, 0], 0.055, BULB),
]));

const model = (name, colour) => ({
  name, set: 'chair-swing', live: true, outline: false, casts: true, ride: { keep: 200 },
  frames: {},
  shapes: { e: chair(colour, true), open: chair(colour, false) },
});

export default [model('chair-swing-chair', role('car1')), model('chair-swing-chair-blue', role('roof1'))];
