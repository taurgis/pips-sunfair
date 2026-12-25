/** @file The giant turtle. From the first pixel park (docs/reference/park/bake/). */
import { giant } from './giant.js';
import { turtle } from './turtle-body.js';

const TAU = Math.PI * 2;

export default giant('turtle', turtle, {
  scale: 2.6,
  // With fewer its parasol loses its pole, and the roof hangs in the air.
  keep: 700,
  tick: (animal, p, k) => animal.tick(p * 1.05, k * 0.7, 0),
  seats: () =>
    Array.from({ length: 8 }, (_, i) => {
      const a = (i * TAU) / 8 + 0.3;
      return [Math.sin(a) * 0.62, 0.8, Math.cos(a) * 0.62, a];
    }),
});
