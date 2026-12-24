// The sketch's carousel and wheel, taken apart: what stands still, what turns, and a seat unit.
import { at, ball, both, cone, cyl, donut, group, mesh, nub, rod, striped } from '../../../art/kit/index.js';
import { deck } from '../../../art/models/rides/parts.js';
const T = Math.PI * 2;
export const horse = (k) => { const [c, d] = [['#ffffff', '#ff8f7d'], ['#c98f5a', '#5fc4ee']][k]; return mesh([
  nub([0, 0.42, 0], [0.13, 0.13, 0.25], c), nub([0, 0.62, 0.23], [0.09, 0.11, 0.13], c), nub([0, 0.55, 0], [0.11, 0.05, 0.1], d),
  ...both((q) => both((e) => cyl(0.028, 0.028, 0.24, c, [0.07 * q, 0.24, 0.14 * e], 6))),
  cyl(0.022, 0.022, 1.5, '#ffd23e', [0, 0.75, 0], 6), nub([0, 0.5, -0.26], [0.05, 0.1, 0.07], d)]); };
const top = () => mesh([cyl(1.32, 1.36, 0.14, '#fff0cf', [0, 0.2, 0], 40), donut(1.34, 0.05, '#ff6a55', [0, 0.27, 0], [Math.PI / 2, 0, 0]),
  cyl(0.34, 0.4, 1.4, '#fff3dc', [0, 0.9, 0], 18),
  ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => nub([Math.sin((i * T) / 8) * 0.38, 0.95, Math.cos((i * T) / 8) * 0.38], [0.09, 0.2, 0.06], i % 2 ? '#5fc4ee' : '#ffd23e')),
  ...striped(1.5, 0.72, 1.98, '#ff6a55', '#fff8ea', 16), donut(1.44, 0.06, '#ffd23e', [0, 1.62, 0], [Math.PI / 2, 0, 0], T, 48),
  ...Array.from({ length: 16 }, (_, i) => nub([Math.sin(((i + 0.5) * T) / 16) * 1.45, 1.55, Math.cos(((i + 0.5) * T) / 16) * 1.45], [0.09, 0.11, 0.06], i % 2 ? '#ff6a55' : '#fff8ea')),
  nub([0, 2.42, 0], [0.13, 0.15, 0.13], '#ffd23e')]);
const Y = 2.25, R = 1.75;
const hub = () => mesh([nub([0, 0, 0.06], [0.62, 0.62, 0.2], '#8a5a34'), nub([0, 0, 0.16], [0.42, 0.42, 0.16], '#a8744d'),
  ...Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * T; return ball([Math.sin(a) * 1.02, Math.cos(a) * 1.02, 0], [0.2, 0.52, 0.05], i % 2 ? '#ffd23e' : '#ffb52e', { seg: [9, 7], rot: [0, 0, -a] }); }),
  donut(R, 0.05, '#5fa84c', [0, 0, 0], [0, 0, 0], T, 48)]);
const legs = () => mesh([...both((s) => rod([[0.95 * s, 0, -0.5], [0.5 * s, 1.1, -0.42], [0, Y, -0.26]], 0.09, '#5fa84c')),
  ...both((s) => rod([[0.95 * s, 0, 0.6], [0.5 * s, 1.1, 0.5], [0, Y, 0.3]], 0.09, '#6cc35a')), ...both((s) => nub([0.9 * s, 0.75, 0.55], [0.34, 0.07, 0.17], '#8bd36f'))]);
const cup = (i) => mesh([cyl(0.3, 0.19, 0.26, ['#ff8f7d', '#5fc4ee'][i], [0, 0, 0], 16), donut(0.3, 0.035, '#fff8ea', [0, 0.13, 0], [Math.PI / 2, 0, 0], T, 18),
  cone(0.36, 0.2, ['#ff6a55', '#2f7de0'][i], [0, 0.72, 0], 14), ...both((s) => cyl(0.018, 0.018, 0.55, '#fff8ea', [0.27 * s, 0.38, 0], 5))]);
// name -> { make, axis, repeat } ; axis y: turns about the pole, z: about the axle of the wheel
export const PARTS = {
  cdeck: { make: () => group(deck(3, 3)), still: true }, ctop: { make: top, axis: 'y', repeat: 1 / 4, plan: 12, more: 40 },
  horse0: { make: () => horse(0), axis: 'y', repeat: 1, plan: 16, more: 32 }, horse1: { make: () => horse(1), axis: 'y', repeat: 1, plan: 16, more: 32 },
  wstill: { make: () => at(group(deck(4, 2.4), at(group(legs()), 0, 0, -0.2)), 0, 0, 0), still: true },
  whub: { make: hub, axis: 'z', repeat: 1 / 8, plan: 12, more: 24 }, cup0: { make: () => cup(0) }, cup1: { make: () => cup(1) },
};
