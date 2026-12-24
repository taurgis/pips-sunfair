/**
 * @file The parasol, for shade: one pole with a round striped umbrella that hangs a little askew, a round rug under it
 * and a bucket with a spade (docs/rides/stalls.md). One pole, so that it is never taken for the shelter.
 */
import { ball, cyl, donut, floor, footPoint, group, mesh, nub, postPoint, ringRim, rod, role, striped, topPoint } from '../../kit/index.js';

const HIGH = 1.14;

/** The umbrella: stripes, a scalloped edge and a knob, round the top of the pole. */
function canopy() {
  const shade = group(mesh([
    ...striped(0.62, 0.27, 0, role('cloth'), role('roof2'), 14),
    ...Array.from({ length: 14 }, (_, i) => {
      const a = ((i + 0.5) / 14) * Math.PI * 2;
      return ball([Math.sin(a) * 0.592, -0.135, Math.cos(a) * 0.592], [0.135, 0.046, 0.02], i % 2 ? role('cloth') : role('roof2'), { rot: [0, a, 0] });
    }),
    nub([0, 0.16, 0], [0.045, 0.04, 0.045], role('trim')),
  ]));
  shade.position.y = HIGH;
  shade.rotation.set(0.11, 0, -0.07);
  return shade;
}

const make = () => group(
  floor(mesh([
    cyl(0.4, 0.4, 0.012, '#5fc4ee', [0, 0.006, 0], 28),
    donut(0.3, 0.02, '#fff8ea', [0, 0.012, 0], [Math.PI / 2, 0, 0], Math.PI * 2, 28),
  ])),
  mesh([
    cyl(0.022, 0.026, HIGH + 0.04, role('post'), [0, (HIGH + 0.04) / 2, 0], 8),
    cyl(0.07, 0.055, 0.1, '#ff6a55', [0.24, 0.062, 0.14], 10),
    donut(0.066, 0.008, '#ffd23e', [0.24, 0.115, 0.14], [0, 0, 0], Math.PI, 12),
    rod([[-0.24, 0.02, 0.2], [-0.16, 0.03, 0.27]], 0.012, '#ffd23e', 4),
    ball([-0.14, 0.03, 0.29], [0.045, 0.012, 0.035], '#ffd23e'),
  ]),
  canopy(),
  ringRim(0.6, HIGH - 0.13, 14),
  postPoint(0, 0.8, 0.03),
  topPoint(-0.02, HIGH + 0.2, -0.02, 0.1),
  footPoint(0.02, 0.02),
);

export default {
  name: 'parasol',
  set: 'common',
  casts: true,
  frames: { e: make },
};
