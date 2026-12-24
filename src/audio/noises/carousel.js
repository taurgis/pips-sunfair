// The merry-go-round: a soft turning, the creak of a pole that goes up and down, a tick of the gear.
import { noise, whoosh, tone } from '../steps.js';

export const carousel = {
  level: 3.0,
  period: 2.4,
  plan: (rng) => [
    whoosh(0, 1.3, 420, 760, 0.16, 1.1),
    whoosh(1.2, 1.3, 760, 420, 0.14, 1.1),
    tone(0.3 + rng() * 0.1, 0.16, 520, 470, 0.03, 'triangle', 0.03),
    tone(1.5 + rng() * 0.1, 0.16, 610, 560, 0.026, 'triangle', 0.03),
    ...[0, 0.6, 1.2, 1.8].map((at) => noise(at, 0.02, 1900 + rng() * 200, 0.1)),
  ],
};
