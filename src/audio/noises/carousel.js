// The merry-go-round: a soft turning, the creak of a pole as a horse goes up and down, a tick of the gear.
// One phrase is one up and down of a horse, 3.5 s at full speed (render/rides/carousel.js), and takes longer
// while the ride turns slower.
import { noise, whoosh, tone } from '../steps.js';

export const carousel = {
  level: 3.0,
  period: 3.5,
  paced: true,
  plan: (rng) => [
    whoosh(0, 1.85, 420, 760, 0.16, 1.1),
    whoosh(1.75, 1.85, 760, 420, 0.14, 1.1),
    tone(0.45 + rng() * 0.1, 0.16, 520, 470, 0.03, 'triangle', 0.03),
    tone(2.2 + rng() * 0.1, 0.16, 610, 560, 0.026, 'triangle', 0.03),
    ...[0, 0.7, 1.4, 2.1, 2.8].map((at) => noise(at, 0.02, 1900 + rng() * 200, 0.1)),
  ],
};
