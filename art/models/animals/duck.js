/**
 * @file The duck, a yellow duckling upright as in the first pixel park: a full breast, a long tail that points up, folded
 * wings of darker gold, a round head, a wide flat bill, and short orange legs on wide webbed feet, set apart and
 * turned a little inward as ducks stand.
 */
import { ball, both, donut, mesh, rod, role } from '../../kit/index.js';
import { visitor } from './visitor.js';
import { waddle } from './walks.js';

const DOWN = '#ffd84d';
const PALE = '#ffe06b';
/** Wings and tail feathers: darker gold, so that the wing shows from the side. */
const WING = '#ffb52e';
const TIP = '#e8b36a';
const BILL = '#ff8f2e';
const DEEP = '#e87929';

/** A strap of the backpack, over one shoulder. */
const strap = (path) => rod(path, 0.017, role('car2', 'dark'), 10);

export const duck = {
  name: 'duck',
  top: 0.198,
  calm: 0.3,
  hip: { x: 0.064, y: 0.138, z: -0.022 },
  leg: { upper: 0.08, lower: 0.082, bend: -1, sole: 0.02, thick: 0.028, colour: BILL },
  toeIn: 0.22,
  neck: [0, 0.164, 0.016],
  shoulder: [0.104, 0.12, 0],
  face: { c: [0, 0.096, 0.006], r: [0.11, 0.102, 0.102], y: 0.122, apart: 48, round: 28, low: 0.014 },

  walk: (phase) => waddle(duck, phase),
  // where the wing tips go to eat and to the belly: [to the side, height, ahead]
  mouth: [0.05, 0.3, 0.19],
  belly: [0.055, 0.19, 0.165],
  // on a bench, and astride (see src/shared/seats.js): hip height, ankles [to each side, height, ahead], joints
  seated: { hip: 0.038, ankle: [0.07, 0.04, 0.09] },
  astride: { hip: 0.004, spread: 0.04, lean: 0.06, ankle: [0.148, -0.135, 0.02], knee: [1, 0.3, -0.3] },
  // where the wing tips are with both wings up in a seat
  raised: { aside: 0.12, up: 0.39, ahead: 0.12 },
  // a flap: the wings high, then level, with the hop
  cheer: [2.3, 1.6],
  cheerHop: 1,
  // the wings that hold a pole
  reach: { upper: 0.14, lower: 0.14, thick: 0.026, paw: 0.032, colour: WING },

  torso: () => [
    ball([0, 0.068, 0.006], [0.128, 0.112, 0.134], DOWN),
    ball([0, 0.068, 0.052], [0.092, 0.09, 0.09], PALE),
  ],
  head: () => [
    ball([0, 0.096, 0.006], [0.11, 0.102, 0.102], PALE),
    ball([0, 0.07, 0.118], [0.074, 0.018, 0.054], BILL),
    ball([0, 0.047, 0.106], [0.05, 0.013, 0.04], DEEP),
  ],
  arm: (s) => mesh([
    ball([0.016 * s, -0.036, -0.004], [0.03, 0.056, 0.082], WING),
    ball([0.012 * s, -0.052, -0.066], [0.018, 0.022, 0.038], TIP, { rot: [0.7, 0, 0] }),
  ]),
  // the wing spread: broad, flat, with feathers that stand apart at its lower edge and its end
  flung: (s) => mesh([
    ball([-0.006 * s, -0.09, -0.006], [0.058, 0.105, 0.024], WING),
    ball([-0.04 * s, -0.12, -0.012], [0.024, 0.062, 0.016], TIP, { rot: [0, 0, -0.35 * s] }),
    ball([-0.022 * s, -0.172, -0.01], [0.022, 0.056, 0.016], TIP, { rot: [0, 0, -0.18 * s] }),
    ball([0.008 * s, -0.19, -0.008], [0.022, 0.05, 0.016], WING),
  ]),
  tail: {
    at: [0, 0.102, -0.082],
    shape: () => [
      ball([0, 0.016, -0.018], [0.052, 0.03, 0.062], DOWN, { rot: [0.6, 0, 0] }),
      ball([0, 0.044, -0.052], [0.03, 0.018, 0.04], WING, { rot: [0.7, 0, 0] }),
    ],
  },
  foot: () => mesh([
    ball([0, -0.006, 0.03], [0.046, 0.014, 0.042], BILL),
    rod([[0, -0.004, 0], [0, -0.006, 0.072]], 0.015, BILL, 4),
    ...both((s) => rod([[0, -0.004, 0], [0.048 * s, -0.007, 0.056]], 0.014, BILL, 4)),
  ]),
  wear: {
    cap: () => [
      ball([0, 0.188, 0.008], [0.078, 0.05, 0.078], role('roof1')),
      ball([0, 0.176, 0.082], [0.052, 0.013, 0.036], role('roof1', 'dark')),
    ],
    scarf: () => [
      donut(0.082, 0.03, role('car1'), [0, 0.166, 0.014], [Math.PI / 2, 0, 0], Math.PI * 2, 20),
      rod([[-0.036, 0.164, 0.092], [-0.052, 0.118, 0.124], [-0.06, 0.07, 0.128]], 0.026, role('car1'), 6),
    ],
    pack: () => [
      ball([0, 0.11, -0.104], [0.08, 0.078, 0.044], role('car2')),
      ball([0, 0.086, -0.14], [0.044, 0.03, 0.012], role('car2', 'dark')),
      ...both((s) => strap([[0.05 * s, 0.15, -0.096], [0.074 * s, 0.176, -0.016], [0.084 * s, 0.136, 0.082], [0.086 * s, 0.08, 0.086]])),
    ],
  },
};

export default visitor(duck);
