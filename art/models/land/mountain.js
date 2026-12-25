/**
 * @file The mountain, a wonder of the island. Taken from the first pixel park (docs/reference/park/bake/), without its
 * baked shadow: that took 0.9 MB of the 8 of the common set, for a shadow that lies under the clouds.
 */
import { ball, cone, group, mesh, rod } from '../../kit/index.js';

const big = (c, r, colour, extra = {}) => ball(c, r, colour, { seg: [18, 12], ...extra });

/** The water's way down the front, as it is in the pictures of the park: it stands a little off the rock. */
const FALL = [
  [0.9, 2.2, 1.35],
  [1.0, 1.4, 1.9],
  [1.05, 0.1, 2.5],
];
/** For the ride, where it is seen from the side too: on the rock of the highest peak, all the way down. */
const onRock = [2.6, 1.8, 1, 0.05].map((h) => {
  const out = 2.6 * (1 - h / 4.2) + 0.04;
  return [out * Math.sin(0.45), h, out * Math.cos(0.45)];
});

function make(fall = FALL) {
  const thing = mesh(
    [
      [0, 0, 2.6, 4.2],
      [-1.7, 0.9, 1.7, 2.6],
      [1.8, 0.7, 1.8, 2.8],
      [0.5, 1.7, 1.3, 1.7],
    ]
      .flatMap(([x, z, r, h], i) => [
        cone(r, h, i % 2 ? '#9db4c6' : '#8aa4ba', [x, h / 2, z], 9),
        cone(r * 0.56, h * 0.56, '#ffffff', [x, h * 0.73, z], 9),
        ...[0, 1, 2, 3].map((k) =>
          big(
            [x + Math.sin(k * 1.6 + i) * r * 0.5, h * 0.44, z + Math.cos(k * 1.6 + i) * r * 0.5],
            [r * 0.16, h * 0.07, r * 0.16],
            '#ffffff',
          ),
        ),
      ])
      .concat([
        rod(fall, 0.16, '#8fdcf2', 10),
      ]),
  );
  thing.scale.setScalar(2.3);
  return group(thing);
}

export default {
  name: 'mountain',
  ride: { big: 6 },
  set: 'land',
  sketch: true,
  frames: { e: () => make() },
  shapes: { e: () => make(onRock) },
};
