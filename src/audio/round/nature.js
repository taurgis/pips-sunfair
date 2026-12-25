// The park itself: birds in the morning, crickets in the evening, rain, the sea at the edge of the
// island, and now and then a voice from the animals that are near.

import { whoosh, tone, noise, bubbles } from '../steps.js';
import { voiceOf } from '../sounds/animals.js';
import { createBed } from './bed.js';
import { createPlace } from './rides.js';

const clamp01 = (value) => Math.min(1, Math.max(0, Number(value) || 0));

/** How much of the dawn chorus there is at tick `t` (0 to 1200, 8:00 to 20:00). */
export const birdsAt = (t) => clamp01(1 - (t - 200) / 500);
/** Crickets come with the lamps. */
export const cricketsAt = (t) => clamp01((t - 950) / 150);

function birdSong(rng) {
  const base = 2400 + rng() * 1400;
  const count = 2 + Math.floor(rng() * 3);
  return Array.from({ length: count }, (_, i) => (
    tone(i * 0.12, 0.08, base * (1 + (i % 2) * 0.12), base * (1.35 - (i % 2) * 0.3), 0.04, 'sine', 0.012)));
}

const cricketSong = (rng) => [0, 0.055, 0.11].map((at) => tone(at, 0.035, 4300 + rng() * 80, 4300, 0.016, 'sine', 0.008));

const wave = (rng) => [
  whoosh(0, 2.6, 380, 900 + rng() * 300, 0.3, 0.6),
  whoosh(1.7, 2.2, 2400, 1200, 0.1, 0.7),
];

/** Drawn water near by: it laps at its bank, far softer than the sea. */
const lapping = (rng) => [
  whoosh(0, 0.7, 620 + rng() * 200, 1100, 0.09, 0.9),
  ...bubbles(rng, { at: 0.12, count: 2 + Math.floor(rng() * 3), gap: 0.13, freq: 430 + rng() * 260, rise: 1.02, peak: 0.05 }),
];

const drop = (rng) => [noise(0, 0.018, 2500 + rng() * 2500, 0.12 + rng() * 0.12)];

/** How loud each part of the park is at full strength, set with tools/sound-levels.mjs. */
const RAIN_LEVEL = 0.05;
const LEVELS = { birds: 2.3, crickets: 4.3, sea: 1.25, water: 1.8, drops: 0.56, animals: 6.7 };
/** The park's own short sounds, each with its level, for the tests. */
export const PARK_PLANS = {
  birds: { plan: birdSong, level: LEVELS.birds },
  crickets: { plan: cricketSong, level: LEVELS.crickets },
  sea: { plan: wave, level: LEVELS.sea },
  water: { plan: lapping, level: LEVELS.water },
  drops: { plan: drop, level: LEVELS.drops },
};

export function createNature(ctx, destination, budget, queue, rng) {
  const rain = createBed(ctx, destination, budget, 'rain', { type: 'bandpass', freq: 3200, q: 0.5 });
  const side = createPlace(ctx, destination);
  side.set(1);
  const state = { t: 0, rain: 0, sea: 0, water: 0, animals: [] };
  /** name -> the audio time of its next turn */
  const next = {};

  /** Something that comes back now and then: `gap` seconds on average, not at all when `gap` is null. */
  function every(name, until, gap, plan, level) {
    if (gap === null) {
      delete next[name];
      return;
    }
    next[name] ??= ctx.currentTime + rng() * gap;
    if (next[name] < ctx.currentTime - 0.5) next[name] = ctx.currentTime;
    while (next[name] < until) {
      queue.add(plan(), next[name], side.input, level, name);
      next[name] += gap * (0.5 + rng());
    }
  }

  function someAnimal() {
    let pick = rng() * state.animals.reduce((sum, [, count]) => sum + count, 0);
    for (const [animal, count] of state.animals) {
      pick -= count;
      if (pick <= 0) return animal;
    }
    return null;
  }

  return {
    setDay(t, wet) {
      state.t = Number(t) || 0;
      state.rain = clamp01(wet);
    },
    setPlace({ animals = {}, sea = 0, water = 0 } = {}) {
      state.animals = Object.entries(animals).filter(([, count]) => count > 0);
      state.sea = clamp01(sea);
      state.water = clamp01(water);
    },
    tick(until) {
      const dry = 1 - state.rain;
      const birds = birdsAt(state.t) * dry;
      const crickets = cricketsAt(state.t) * dry;
      const crowd = Math.min(1, state.animals.reduce((sum, [, count]) => sum + count, 0) / 40);
      every('birds', until, birds > 0.05 ? 2.2 / birds : null, () => birdSong(rng), LEVELS.birds * (0.6 + birds * 0.4));
      every('crickets', until, crickets > 0.05 ? 0.75 : null, () => cricketSong(rng), LEVELS.crickets * crickets);
      every('sea', until, state.sea > 0.05 ? 4 : null, () => wave(rng), LEVELS.sea * state.sea);
      every('water', until, state.water > 0.05 ? 1.6 : null, () => lapping(rng), LEVELS.water * (0.4 + state.water * 0.6));
      every('drops', until, state.rain > 0.05 ? 0.2 : null, () => drop(rng), LEVELS.drops * state.rain);
      every('animals', until, crowd > 0.02 ? 1.6 / crowd : null, () => {
        const animal = someAnimal();
        return animal ? voiceOf((index, octave = 0) => 72 + [0, 2, 4, 7, 9][index % 5] + 12 * (octave + Math.floor(index / 5)), animal) : [];
      }, LEVELS.animals * 0.35);
      rain.set(state.rain * RAIN_LEVEL);
    },
    stop() {
      rain.stop();
      for (const name of Object.keys(next)) delete next[name];
    },
  };
}
