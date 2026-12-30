/**
 * @file The boat of the Moon ferry (docs/rides/moon-ferry.md), in two halves with a hinge between them, so that it
 * goes over a top and through a dip: two rows of two seats in each, wooden sides with a cream rim and round
 * windows, and under it the wheels of a coaster car. `front` has a rounded bow with a little moon lamp, `back` a
 * rounded stern with a lantern on a stick. `open` is the half that Pip is in. A live part: its middle is on the rails.
 */
import { INK, ball, both, box, glowing, group, mesh, nub, rod, role, seat } from '../../kit/index.js';
import { CAR } from '../../../src/core/coaster/shape.js';
import { SORTS } from '../../../src/core/coaster/sorts.js';
import { bogie } from './car.js';

const WOOD = '#b9773f';
const DARKWOOD = '#8a5230';
const CREAM = '#fff3d0';
const IRON = '#5b7a8c';
/** A half reaches this far from its middle: two of them stand one tile apart with a slit for the hinge. */
const BACK = -0.48;
const FRONT = 0.46;
const { half } = CAR;
const { up, aside } = CAR.seat;

/** What both halves have: wheels, frame, floor, sides, and the two rows with their backs and bars. */
function hull() {
  const { axle, ahead } = SORTS.ferry;
  const edge = half - 0.015;
  const mid = (BACK + FRONT) / 2;
  const long = FRONT - BACK;
  return [
    ...both((s) => [bogie(s, axle), bogie(s, -axle)].flat()),
    box(0.3, 0.035, long - 0.1, 0.012, IRON, [0, 0.11, mid]),
    box((half - 0.04) * 2, 0.085, long - 0.02, 0.04, role('car1', 'dark'), [0, up - 0.045, mid]),
    ...both((s) => [
      box(0.03, 0.15, long - 0.02, 0.014, WOOD, [edge * s, up + 0.055, mid]),
      box(0.046, 0.026, long, 0.012, CREAM, [edge * s, up + 0.138, mid]),
      box(0.034, 0.016, long - 0.04, 0.006, DARKWOOD, [edge * s, up + 0.045, mid]),
      ...[0.24, 0.5, 0.76].flatMap((share) => [
        nub([(edge + 0.012) * s, up + 0.06, BACK + long * share], [0.012, 0.042, 0.042], CREAM),
        nub([(edge + 0.018) * s, up + 0.06, BACK + long * share], [0.012, 0.026, 0.026], '#7fc4ee'),
      ]),
    ]).flat(),
    ...ahead.flatMap((row) => [
      box(half * 2 - 0.03, 0.22, 0.03, 0.012, WOOD, [0, up + 0.1, row - 0.19]),
      box(half * 2 - 0.06, 0.03, 0.042, 0.012, CREAM, [0, up + 0.21, row - 0.19]),
      box(half * 2 - 0.08, 0.014, 0.22, 0.006, '#ffe2a0', [0, up - 0.003, row - 0.04]),
      rod([[-edge, up + 0.135, row + 0.17], [0, up + 0.14, row + 0.165], [edge, up + 0.135, row + 0.17]], 0.015, role('trim'), 8),
    ]),
  ];
}

/**
 * The bow: round and short, with a stem that curls up and holds a little moon lamp, and under it a sleepy face. It
 * ends close before the sides, so that where the rails curve up ahead nothing of them comes into it.
 */
const bow = () => [
  ball([0, up + 0.02, FRONT - 0.085], [half - 0.02, 0.095, 0.105], WOOD),
  ball([0, up + 0.1, FRONT - 0.09], [half - 0.07, 0.035, 0.09], CREAM),
  rod([[0, up + 0.09, FRONT - 0.01], [0, up + 0.22, FRONT + 0.005], [0, up + 0.3, FRONT - 0.02]], 0.018, DARKWOOD, 8),
  ball([0, up + 0.35, FRONT - 0.035], [0.062, 0.066, 0.055], glowing('#fff0a8')),
  nub([0.022, up + 0.37, FRONT + 0.012], [0.017, 0.017, 0.01], glowing('#f2d98c')),
  nub([-0.022, up + 0.335, FRONT + 0.012], [0.011, 0.011, 0.008], glowing('#f2d98c')),
  ...both((s) => nub([0.1 * s, up + 0.035, FRONT + 0.012], [0.035, 0.009, 0.01], INK)),
  nub([0, up - 0.005, FRONT + 0.018], [0.02, 0.016, 0.01], INK),
];

/** The stern: round, with a lantern on a stick at one corner. */
const stern = () => [
  ball([0, up + 0.02, BACK + 0.04], [half - 0.025, 0.11, 0.1], WOOD),
  rod([[half - 0.08, up + 0.1, BACK], [half - 0.08, up + 0.34, BACK - 0.03]], 0.013, DARKWOOD, 6),
  ball([half - 0.08, up + 0.385, BACK - 0.035], [0.048, 0.058, 0.048], glowing('#ffd84d')),
  box(0.06, 0.016, 0.06, 0.004, role('car1'), [half - 0.08, up + 0.445, BACK - 0.035]),
];

/** The four seats, row by row, the outer one first seen from the front. */
const seats = () => SORTS.ferry.ahead.flatMap((row) => [seat(aside, up, row), seat(-aside, up, row)]);

const boat = (ends) => () => group(mesh([...hull(), ...ends()]), ...seats());

export default {
  name: 'moon-boat',
  set: SORTS.ferry.ride,
  outline: false,
  live: true,
  ride: { big: 1.4, keep: 800 },
  frames: {},
  shapes: { front: boat(bow), back: boat(stern), open: boat(bow) },
};
