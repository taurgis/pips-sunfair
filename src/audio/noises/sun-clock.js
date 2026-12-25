// The Sun Clock: tick and tock of the pendulum on the park's beat, and a soft purr of the wheels in the house.
import { noise, tone } from '../steps.js';
import { PARK_BPM } from '../music/tunes.js';

/** The park's beat, so that the clock never ticks against the tune. */
const BEAT = 60 / PARK_BPM;

export const sunClock = {
  /** The sound it strikes with on the hour and calls with on the half hour (app/noises.js). */
  strikes: 'chime',
  level: 3.2,
  period: 4 * BEAT,
  plan: (rng) => [
    ...[0, 1, 2, 3].map((beat) => tone(beat * BEAT, 0.05, beat % 2 ? 900 : 1250, beat % 2 ? 620 : 860, 0.05, 'triangle', 0.002)),
    ...Array.from({ length: 6 }, (_, i) => noise(i * 0.4 + 0.1 + rng() * 0.08, 0.05, 260, 0.06)),
  ],
};
