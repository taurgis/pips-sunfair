/** @file The giant octopus. From the first pixel park (docs/reference/park/bake/). */
import { giant } from './giant.js';
import { octopus } from './octopus-body.js';

const TAU = Math.PI * 2;
/** The clock of its arms in a ride, p from 0 to 1. */
const clock = (p) => p * 1.65 - 0.8;

export default giant('octopus', octopus, {
  scale: 2.6,
  // Far off it still has its eyes, and its arms still reach its seats.
  keep: 700,
  tick: (animal, p, k) => animal.tick(clock(p), k, 0),
  seats: (p, k) =>
    Array.from({ length: 6 }, (_, arm) => {
      const e = Math.sin(clock(p) * 1.9 + arm * 1.05) * -0.2 * k;
      const a = (arm * TAU) / 6;
      const y = 0.56 * Math.cos(e) - 1.2 * Math.sin(e);
      const r = 1.2 * Math.cos(e) + 0.56 * Math.sin(e);
      return [Math.sin(a) * r, y, Math.cos(a) * r, a];
    }),
});
