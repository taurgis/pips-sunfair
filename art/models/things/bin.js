/**
 * @file The bin: a creature of its own that eats paper. Two feet, a round green body with a wide mouth at the height of
 * a paw, a lid with two eyes on top and a small door at the back that it is emptied by (docs/rides/stalls.md). It
 * blinks and chews twice after a bite; which picture when is `binFrame` in render/crowd/friends.js.
 */
import { INK, ball, both, box, cyl, donut, footPoint, group, mesh, nub, rod, topPoint } from '../../kit/index.js';

const SKIN = '#6cc35a';
const DEEP = '#3f8f47';
const LID = '#8bd36f';
const FEET = '#ff9a3c';

/** The mouth at [0, 0.37]: half its width and height, and how much of the tongue shows. */
function mouth(wide, high, tongue) {
  return [
    nub([0, 0.36, 0.148], [wide + 0.012, high + 0.012, 0.032], DEEP),
    nub([0, 0.36, 0.158], [wide, high, 0.032], INK),
    ...(tongue ? [nub([0, 0.36 - high * 0.45, 0.174], [wide * 0.55, high * 0.34, 0.022], '#ff7a9d')] : []),
  ];
}

const eyes = (shut) => both((s) => {
  const x = 0.082 * s;
  const white = [nub([x, 0.57, 0.07], [0.058, 0.064, 0.05], '#ffffff')];
  if (shut) return [nub([x, 0.57, 0.07], [0.06, 0.064, 0.052], LID), box(0.066, 0.016, 0.014, 0.004, INK, [x, 0.56, 0.125])];
  return [...white, nub([x, 0.574, 0.114], [0.03, 0.036, 0.02], INK)];
});

const body = () => [
  ...both((s) => [
    ball([0.085 * s, 0.026, 0.055], [0.062, 0.028, 0.092], FEET),
    cyl(0.028, 0.032, 0.07, FEET, [0.085 * s, 0.06, 0.02], 8),
  ]),
  cyl(0.172, 0.136, 0.36, SKIN, [0, 0.26, 0], 22),
  donut(0.138, 0.022, DEEP, [0, 0.09, 0], [Math.PI / 2, 0, 0], Math.PI * 2, 28),
  donut(0.172, 0.022, DEEP, [0, 0.44, 0], [Math.PI / 2, 0, 0], Math.PI * 2, 28),
  // the lid with its knob at the back, and the door that the paper comes out by
  nub([0, 0.46, 0], [0.18, 0.09, 0.18], LID),
  box(0.09, 0.04, 0.04, 0.01, '#5b7a8c', [0, 0.47, -0.17]),
  box(0.13, 0.14, 0.02, 0.008, DEEP, [0, 0.2, -0.158]),
  nub([0.035, 0.2, -0.174], [0.014, 0.014, 0.012], '#ffd23e'),
];

/** A crumpled paper in the corner of the mouth, going in. */
const bite = (x, y) => [nub([x, y, 0.19], [0.038, 0.032, 0.028], '#ffffff'), nub([x + 0.024, y + 0.012, 0.185], [0.022, 0.022, 0.018], '#e3ecf2')];

function make({ open = 0.05, high = 0.03, tongue = true, shut = false, paper = null, puff = 0, squash = 0 }) {
  const thing = group(mesh([
    ...body(),
    ...mouth(0.082 + open, high, tongue),
    ...eyes(shut),
    ...(paper ? bite(...paper) : []),
    ...(puff ? both((s) => ball([0.13 * s, 0.32, 0.08], [0.05 * puff, 0.045 * puff, 0.05 * puff], SKIN)) : []),
    rod([[-0.01, 0.53, -0.04], [0.02, 0.6, -0.06]], 0.008, DEEP, 4),
    nub([0.04, 0.61, -0.06], [0.034, 0.016, 0.022], '#4d9a3f'),
  ]));
  thing.scale.y = 1 - squash;
  // turned a little to the viewer, so that the mouth is seen
  thing.rotation.y = Math.PI / 8;
  return group(thing);
}

const still = () => group(make({ open: 0.008, high: 0.042 }), topPoint(0, 0.66, 0, 0.14), footPoint(0.09, 0.06));

export default {
  name: 'bin',
  set: 'common',
  frames: {
    e: still,
    blink: () => make({ open: 0.008, high: 0.042, shut: true }),
    open: () => make({ open: 0.03, high: 0.085 }),
    bite: () => make({ open: 0.02, high: 0.06, paper: [0.04, 0.35] }),
    chew0: () => make({ open: 0.022, high: 0.012, tongue: false, shut: true, puff: 1, squash: 0.045 }),
    chew1: () => make({ open: -0.01, high: 0.038, tongue: false, shut: true, puff: 0.7 }),
  },
  shapes: { e: still },
};
