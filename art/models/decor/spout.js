/** @file A small fountain: two bowls, a jet and drops that fall. In the evening its water is lit. */
import { box, cyl, donut, floor, footPoint, glowing, group, lamp, mesh, nub, ringRim, rod, topPoint, turns } from '../../kit/index.js';

const TAU = Math.PI * 2;

const basin = () => [
  mesh([
    cyl(0.4, 0.43, 0.13, '#d3dadd', [0, 0.065, 0], 24),
    donut(0.39, 0.035, '#e6ecee', [0, 0.14, 0], [Math.PI / 2, 0, 0], TAU, 24),
    cyl(0.36, 0.36, 0.02, '#5fc4ee', [0, 0.14, 0], 24),
    cyl(0.055, 0.09, 0.42, '#d3dadd', [0, 0.34, 0], 10),
    cyl(0.2, 0.08, 0.09, '#e6ecee', [0, 0.57, 0], 16),
    cyl(0.17, 0.17, 0.02, '#8fdcf2', [0, 0.62, 0], 16),
    // the lights under the water
    box(0.08, 0.04, 0.08, 0.019, glowing('#c6eefb'), [0.19, 0.155, 0.19]),
    box(0.08, 0.04, 0.08, 0.019, glowing('#c6eefb'), [-0.22, 0.155, 0.16]),
  ]),
  floor(mesh([cyl(0.47, 0.47, 0.012, '#b9c2c6', [0, 0.006, 0], 24)])),
];

/** The jet in the middle, and six arcs of drops from the upper bowl; `p` moves the drops along them. */
function water(p) {
  const drops = Array.from({ length: 6 }, (_, i) =>
    [0, 1, 2].map((k) => {
      const t = (k + p + (i % 2) / 2) / 3 % 1;
      const a = (i / 6) * TAU + 0.3;
      const far = 0.16 + t * 0.15;
      return nub([Math.sin(a) * far, 0.64 + t * 0.14 - t * t * 0.58, Math.cos(a) * far], [0.024, 0.034, 0.024], k === 1 ? '#ffffff' : '#c6eefb');
    }),
  ).flat();
  const tall = 0.92 + Math.sin(p * TAU) * 0.03;
  return mesh([rod([[0, 0.6, 0], [0, (0.6 + tall) / 2, 0], [0, tall, 0]], 0.028, '#c6eefb', 6), nub([0, tall, 0], [0.065, 0.055, 0.065], '#ffffff'), ...drops]);
}

const make = (p) => group(...basin(), water(p));

export default {
  name: 'spout',
  set: 'common',
  frames: {
    e: () => group(make(0), ringRim(0.42, 0.16, 8), topPoint(0, 0.98, 0, 0.15), footPoint(0.2, 0.2), lamp(0, 0.2, 0, 0.6)),
    ...turns(3, make),
  },
};
