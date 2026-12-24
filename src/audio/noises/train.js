// The little train (docs/rides/park-train.md): the whistle of a kettle that boils before a crossing, the rattle
// of its wheels over planks, and its bell when it leaves a stop. Soft all of them: a kettle, never a siren.
import { noise, whoosh, tone, glide } from '../steps.js';

/** Two knocks of a pair of wheels over a joint, then the next pair. */
export const train = {
  level: 6.5,
  period: 1.4,
  plan: (rng) => [
    whoosh(0, 0.6, 700, 520, 0.07, 1.1),
    whoosh(0.7, 0.6, 760, 560, 0.06, 1.1),
    ...[0, 0.14, 0.7, 0.84].map((at, i) => noise(at + rng() * 0.01, 0.025, 1500 + (i % 2) * 260, 0.11)),
    ...[0, 0.7].map((at) => tone(at + 0.01, 0.06, 620, 480, 0.03, 'triangle', 0.006)),
  ],
};

/** One note that rises as the water boils, with its breath of steam. */
export const trainWhistle = {
  level: 1.15,
  period: 8,
  plan: () => [
    glide(0, 1.1, 560, 860, 0.07),
    glide(0.04, 1.06, 704, 1080, 0.025),
    whoosh(0, 1.1, 1400, 2200, 0.05, 2),
  ],
};

export const trainBell = {
  level: 1.6,
  period: 8,
  plan: () => [
    tone(0, 0.4, 1320, 1318, 0.08, 'sine', 0.004),
    tone(0.004, 0.2, 2640, 2636, 0.02, 'sine', 0.004),
    tone(0.24, 0.5, 1322, 1318, 0.065, 'sine', 0.004),
  ],
};
