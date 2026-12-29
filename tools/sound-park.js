// Runs in the meter's page (tools/sound-levels.mjs): the park round you, which only this game plays.

import { createBudget } from '../src/audio/budget.js';
import { createHeard, createRound } from '../src/audio/round/index.js';
import { mulberry32 } from '../src/audio/music/theory.js';

export default function playPark({ ctx, graph, seed, seconds, park }) {
  if (!park) return;
  // The park plans itself a moment ahead, so it gets a clock that can be moved by hand.
  let clock = 0;
  const timed = new Proxy(ctx, {
    get: (target, key) => {
      if (key === 'currentTime') return clock;
      const value = target[key];
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
  const heard = Object.assign(createHeard(), park);
  const around = createRound(timed, graph.sfx, createBudget(() => clock), mulberry32(seed), heard);
  for (; clock < seconds - 0.3; clock += 0.05) around.tick(0.25);
}
