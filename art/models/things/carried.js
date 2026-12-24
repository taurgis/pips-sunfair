/**
 * @file What a visitor carries, drawn beside them: an ice cream, a paper cone of chips, a cup with a straw, a crumpled
 * paper, a balloon (the old umbrellas until the weather has its own). A friend holds the first three out over the counter (render/crowd/friends.js). Each
 * has its own outline, so that it is told apart without colour.
 */
import { ball, box, cone, cyl, donut, mesh, nub, rod, striped } from '../../kit/index.js';

const big = (c, r, colour, extra = {}) => ball(c, r, colour, { seg: [18, 12], ...extra });

const iceCone = () => mesh([
  cone(0.052, 0.14, '#f0b566', [0, 0, 0], 10).rotateX(Math.PI).translate(0, 0.1, 0),
  ball([0, 0.185, 0], [0.07, 0.056, 0.07], '#ff9dbb'),
  ball([0, 0.25, 0], [0.052, 0.05, 0.052], '#fff3c9'),
  nub([0.008, 0.302, 0], [0.018, 0.018, 0.018], '#ff5a4a'),
]);
const chips = () => mesh([
  cyl(0.064, 0.034, 0.12, '#ff6a55', [0, 0.1, 0], 8),
  cyl(0.068, 0.068, 0.018, '#fff8ea', [0, 0.122, 0], 8),
  ...[-2, -1, 0, 1, 2].map((k) => box(0.019, 0.1, 0.019, 0.003, '#ffd23e', [k * 0.023, 0.19 + Math.abs(k % 2) * 0.02, (k % 2) * 0.014])),
]);
const cup = () => mesh([
  cyl(0.058, 0.042, 0.13, '#5fc4ee', [0, 0.1, 0], 12),
  cyl(0.064, 0.064, 0.022, '#ffffff', [0, 0.17, 0], 12),
  donut(0.05, 0.008, '#ffd84d', [0, 0.1, 0], [Math.PI / 2, 0, 0], Math.PI * 2, 14),
  rod([[0, 0.17, 0], [0.012, 0.25, 0], [0.048, 0.268, 0]], 0.012, '#ff5a4a', 6),
]);
const litterPaper = () => mesh([nub([0, 0.06, 0], [0.09, 0.065, 0.08], '#ffffff'), nub([0.05, 0.08, 0.03], [0.05, 0.05, 0.05], '#e3ecf2')]);
// The two umbrellas are as they were: the weather has its own (art/models/things/umbrella.js).
const brolly = (a, b) => mesh([...striped(0.3, 0.17, 0.82, a, b, 8), cyl(0.012, 0.012, 0.5, '#8a5a34', [0, 0.6, 0], 5)]);
const balloon = (colour) => mesh([
  big([0, 0.7, 0], [0.15, 0.19, 0.15], colour),
  nub([0, 0.505, 0], [0.026, 0.022, 0.026], colour),
  rod([[0, 0.5, 0], [0.02, 0.2, 0]], 0.012, '#ffffff', 4),
]);

const frames = {
  cone: iceCone,
  chips,
  cup,
  paper: litterPaper,
  brolr: () => brolly('#ff5a4a', '#ffffff'),
  brolb: () => brolly('#2f9de0', '#ffe08a'),
  balloonr: () => balloon('#ff5a4a'),
  balloonb: () => balloon('#2f9de0'),
};

export default {
  name: 'carried',
  set: 'common',
  outline: false,
  frames,
  // Each of them is carried beside a visitor, in the ride too.
  shapes: frames,
};
