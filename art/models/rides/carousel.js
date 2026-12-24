/**
 * @file The carousel (docs/rides/carousel.md). `carousel` stands still: the step, the fence with its gates, the
 * booth, the middle with its mirrors and the flag. The floor and the roof turn: they are live parts
 * (`carousel-deck`, `carousel-top` in carousel-turning.js), as are the horses, the chariot and the poles
 * (art/models/rides/carousel-mounts.js). Every number comes from render/rides/carousel.js.
 */
import { ball, cyl, donut, footPoint, frontPoint, group, lamp, mesh, nub, postPoint, ringRim, rod, role, seat, topPoint } from '../../kit/index.js';
import { floorDisk, roof } from './carousel-turning.js';
import { around, booth, step } from './form.js';
import show, { CAROUSEL } from '../../../src/render/rides/carousel.js';
import { onRing } from '../../../src/render/rides/form.js';
import RIDE from '../../../src/shared/catalog/rides/carousel.js';

const TAU = Math.PI * 2;
const GOLD = role('trim');

/** Turns a flat thing to look outward at turn `a`, at radius `r` and height `y`. */
function outward(a, r, y, ...shapes) {
  return shapes.map((shape) => shape.rotateY(a * TAU).translate(...[onRing(a, r)[0], y, onRing(a, r)[1]]));
}

/** The middle: a drum of mirrors and painted panels round the centre pole. It stands still. */
function middle() {
  const tall = CAROUSEL.boards - CAROUSEL.deck;
  const panel = (i) => {
    const a = (i + 0.5) / 8;
    const mirror = i % 2 === 0;
    return outward(a, 0.375, CAROUSEL.deck + tall * 0.55,
      ball([0, 0, 0], [0.11, 0.3, 0.025], mirror ? '#c6eefb' : role('car1', 'light')),
      donut(0.12, 0.014, GOLD, [0, 0, 0.005], [0, 0, 0], TAU, 20).scale(1, 2.6, 1),
      nub([0, -0.02, 0.03], [0.03, 0.05, 0.015], mirror ? '#ffffff' : role('bloom')),
      nub([0, 0.36, 0.02], [0.035, 0.035, 0.02], GOLD));
  };
  return mesh([
    cyl(0.42, 0.44, 0.1, role('base', 'dark'), [0, CAROUSEL.deck + 0.05, 0], 32),
    cyl(0.36, 0.36, tall, role('post'), [0, CAROUSEL.deck + tall / 2, 0], 24),
    cyl(0.41, 0.41, 0.07, GOLD, [0, CAROUSEL.deck + 0.2, 0], 32),
    cyl(0.41, 0.41, 0.07, GOLD, [0, CAROUSEL.boards - 0.14, 0], 32),
    cyl(0.1, 0.1, 1.1, role('post'), [0, CAROUSEL.boards + 0.45, 0], 10),
    ...Array.from({ length: 8 }, (_, i) => panel(i)).flat(),
  ]);
}

/** The flag on the top, which stays with the wind while the roof turns under it. */
const flag = () => mesh([
  cyl(0.014, 0.014, 0.32, role('post'), [0, 3.06, 0], 6),
  rod([[0.01, 3.19, 0], [0.12, 3.17, 0.02], [0.24, 3.19, -0.01]], 0.036, role('car1'), 8),
  rod([[0.01, 3.13, 0], [0.09, 3.13, 0.015], [0.17, 3.14, 0]], 0.028, role('car1', 'dark'), 8),
  nub([0, 3.23, 0], [0.025, 0.025, 0.025], GOLD),
]);

/**
 * The eight seats as the ride stands at rest. The park draws its riders where the show says, and reads here how
 * they sit: astride on the horses, on the bench in the chariot.
 */
const seats = () => Array.from({ length: RIDE.seats }, (_, n) => {
  const [x, y, height, turn] = show.carry(n, 0, 0);
  return seat(x, height, y, turn, n < CAROUSEL.places - 1 ? 'straddle' : 'sit');
});

const still = () => group(
  ...seats(),
  step(CAROUSEL.step),
  around(RIDE),
  booth(RIDE),
  middle(),
  flag(),
  ringRim(CAROUSEL.roof + 0.01, CAROUSEL.boards + 0.02, 24),
  topPoint(0, 3.25, 0, 0.3),
  postPoint(0, 1.1, 0.42),
  frontPoint(0, 1.0, 0.43),
  footPoint(RIDE.w - RIDE.cx - 0.22, -RIDE.cy + 0.22),
  ...[0.1, 0.35, 0.65, 0.9].map((a) => lamp(onRing(a, 1.2)[0], CAROUSEL.deck, onRing(a, 1.2)[1], 0.75)),
);

/** What turns is drawn live from its shape. */
/** All faces are kept: they are few already (carousel-turning.js). */
const live = (name, make) => ({ name, set: 'meadow', live: true, outline: false, ride: { keep: 2000 }, frames: {}, shapes: { e: make } });

export default [
  { name: 'carousel', set: 'meadow', casts: true, ride: { big: 6 }, frames: { e: still } },
  live('carousel-deck', floorDisk),
  live('carousel-top', roof),
];
