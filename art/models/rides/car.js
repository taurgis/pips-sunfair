/**
 * @file A car of the coaster (docs/rides/coaster.md): a low tub with a rounded nose, two seats side by side with a
 * bar over the lap and a back with head rests, and on each side a wheel box that holds the rail from three sides.
 * A live part: the park draws it where the track says, with its slope and its lean. `0` leads and has a face,
 * `1` and `2` follow, `open` is the car that Pip is in.
 */
import * as THREE from 'three';
import { INK, ball, both, box, cone, glowing, group, mesh, nub, paintFlat, rod, role, seat } from '../../kit/index.js';
import { CAR, GAUGE, RAIL_HALF } from '../../../src/core/coaster/shape.js';

const WHEEL = '#2f4767';
const IRON = '#5b7a8c';

/** A wheel as a disc, its axle along x (`flat`: along the height, for the wheel that runs beside the rail). */
const disc = (r, wide, [x, y, z], colour, flat = false) => {
  const g = new THREE.CylinderGeometry(r, r, wide, 14);
  if (!flat) g.rotateZ(Math.PI / 2);
  return paintFlat(g.translate(x, y, z), colour);
};

/** The wheels at one end of one side: on top of the rail, outside it and under it, in an open yoke. */
export function bogie(side, z) {
  const x = GAUGE * side;
  const top = RAIL_HALF + CAR.wheel;
  return [
    // the wheel that runs, big enough to be seen as a wheel from the side, with its hub
    disc(CAR.wheel, 0.05, [x, top, z], WHEEL),
    disc(CAR.wheel * 0.42, 0.064, [x, top, z], role('trim')),
    disc(0.028, 0.03, [x + (RAIL_HALF + 0.029) * side, 0, z], WHEEL, true),
    disc(0.026, 0.028, [x + 0.026 * side, -RAIL_HALF - 0.027, z], WHEEL),
    // the yoke that holds all three to the frame, narrow, so that the wheels show
    box(0.022, 0.13, 0.026, 0.006, IRON, [x + 0.08 * side, -0.005, z]),
    box(0.09, 0.014, 0.022, 0.005, IRON, [x + 0.05 * side, -RAIL_HALF - 0.027, z]),
    box(0.1, 0.02, 0.026, 0.006, IRON, [x + 0.045 * side, 0.075, z]),
  ];
}

/** What every car has: the frame and its wheels, the tub, the seats, their backs, and the bar. */
function body(colour) {
  const { half, long, seat: { aside, up, ahead }, axle } = CAR;
  const edge = half - 0.015;
  const paint = role(colour);
  const dim = role(colour, 'dark');
  return [
    ...both((s) => [bogie(s, axle), bogie(s, -axle)].flat()),
    box(0.3, 0.035, long - 0.08, 0.012, IRON, [0, 0.11, 0]),
    // the floor of the tub, rounded below
    box((half - 0.05) * 2, 0.07, long - 0.04, 0.03, dim, [0, up - 0.035, 0]),
    ...both((s) => [
      // a side: low, so that a rider is seen from the lap up
      box(0.03, 0.12, long - 0.1, 0.014, paint, [edge * s, up + 0.055, -0.005]),
      box(0.042, 0.022, long - 0.1, 0.01, role('roof2'), [edge * s, up + 0.122, -0.005]),
      // the cushion, and the head rest behind it
      box(0.3, 0.014, 0.3, 0.006, '#ffe2a0', [aside * s, up - 0.004, ahead]),
      nub([aside * s, up + 0.27, -long / 2 + 0.02], [0.075, 0.05, 0.022], '#ffcf70'),
      // where the bar turns
      nub([edge * s, up + 0.13, 0.2], [0.028, 0.028, 0.028], role('trim')),
    ]).flat(),
    // the back of both seats
    box(half * 2, 0.24, 0.032, 0.014, paint, [0, up + 0.11, -long / 2 + 0.012]),
    box(half * 2 - 0.04, 0.035, 0.042, 0.012, role('roof2'), [0, up + 0.232, -long / 2 + 0.012]),
    // the bar over the lap
    rod([[-edge, up + 0.135, 0.2], [0, up + 0.14, 0.195], [edge, up + 0.135, 0.2]], 0.017, role('trim'), 8),
  ];
}

/** The nose of the car that leads: rounded, with two ears, eyes and a button nose, and a lamp. */
function face(colour) {
  const { long, seat: { up } } = CAR;
  const z = long / 2 - 0.03;
  return [
    ball([0, up + 0.04, z], [0.29, 0.11, 0.1], role(colour)),
    ...both((s) => [
      cone(0.065, 0.13, role(colour), [0.19 * s, up + 0.19, z - 0.015], 10),
      cone(0.032, 0.075, '#fff8ea', [0.19 * s, up + 0.18, z + 0.02], 8),
      nub([0.1 * s, up + 0.085, z + 0.083], [0.03, 0.036, 0.022], '#fff8ea'),
      nub([0.1 * s, up + 0.082, z + 0.102], [0.018, 0.022, 0.012], INK),
      nub([0.21 * s, up + 0.02, z + 0.06], [0.035, 0.028, 0.02], glowing('#ffd84d')),
    ]).flat(),
    nub([0, up + 0.03, z + 0.108], [0.045, 0.034, 0.025], INK),
  ];
}

/** The front of the cars that follow: a plain rounded cowl with a stripe. */
function cowl(colour) {
  const { half, long, seat: { up } } = CAR;
  const z = long / 2 - 0.03;
  return [
    box(half * 2, 0.17, 0.07, 0.033, role(colour), [0, up + 0.035, z]),
    box(half * 1.3, 0.035, 0.078, 0.015, role('roof2'), [0, up + 0.075, z]),
  ];
}

/** The two seats: the outer one first, seen from the front of the car. */
const seats = () => {
  const { aside, up, ahead } = CAR.seat;
  return [seat(aside, up, ahead), seat(-aside, up, ahead)];
};

const lead = (colour) => () => group(mesh([...body(colour), ...face(colour)]), ...seats());
const follow = (colour, tail) => () =>
  group(mesh([
    ...body(colour),
    ...cowl(colour),
    ...(tail ? [nub([0, CAR.seat.up + 0.06, -CAR.long / 2 - 0.008], [0.04, 0.035, 0.018], glowing('#ff5a4a'))] : []),
  ]), ...seats());

export default {
  name: 'coaster-car',
  set: 'coaster',
  outline: false,
  live: true,
  ride: { big: 1.2, keep: 700 },
  frames: {},
  shapes: {
    0: lead('car1'),
    1: follow('trim'),
    2: follow('cloth'),
    3: follow('car2', true),
    open: lead('car1'),
  },
};
