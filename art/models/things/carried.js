/** @file What a visitor carries: an ice cream, a paper, an umbrella, a balloon. Taken from the first pixel park, as it is. */
import { ball, cone, cyl, mesh, nub, rod, striped } from '../../kit/index.js';

const big = (c, r, colour, extra = {}) => ball(c, r, colour, { seg: [18, 12], ...extra });

const iceCone = () =>
  mesh([cone(0.05, 0.13, '#f0b566', [0, 0, 0], 8).rotateX(Math.PI).translate(0, 0.1, 0), nub([0, 0.2, 0], [0.07, 0.07, 0.07], '#ff9dbb')]);
const litterPaper = () => mesh([nub([0, 0.06, 0], [0.09, 0.065, 0.08], '#ffffff'), nub([0.05, 0.08, 0.03], [0.05, 0.05, 0.05], '#e3ecf2')]);
const redBrolly = () => mesh([...striped(0.3, 0.17, 0.82, '#ff5a4a', '#ffffff', 8), cyl(0.012, 0.012, 0.5, '#8a5a34', [0, 0.6, 0], 5)]);
const blueBrolly = () => mesh([...striped(0.3, 0.17, 0.82, '#2f9de0', '#ffe08a', 8), cyl(0.012, 0.012, 0.5, '#8a5a34', [0, 0.6, 0], 5)]);
const redBalloon = () =>
  mesh([
    big([0, 0.7, 0], [0.15, 0.19, 0.15], '#ff5a4a'),
    rod(
      [
        [0, 0.5, 0],
        [0.02, 0.2, 0],
      ],
      0.012,
      '#ffffff',
      4,
    ),
  ]);
const blueBalloon = () =>
  mesh([
    big([0, 0.7, 0], [0.15, 0.19, 0.15], '#2f9de0'),
    rod(
      [
        [0, 0.5, 0],
        [0.02, 0.2, 0],
      ],
      0.012,
      '#ffffff',
      4,
    ),
  ]);

const frames = { cone: iceCone, paper: litterPaper, brolr: redBrolly, brolb: blueBrolly, balloonr: redBalloon, balloonb: blueBalloon };

export default {
  name: 'carried',
  set: 'common',
  sketch: true,
  outline: false,
  frames,
  // Each of them is carried beside a visitor, in the ride too.
  shapes: frames,
};
