/**
 * @file The frame loop of pips-engine, with the judge of a slow device: a device
 * that cannot keep the pace of its screen gets 30 even pictures a second instead
 * of an uneven 40 (IM4, as the other Pip games: the judge is the engine's too).
 * The park is made of pixels, so it never gets softer.
 */

import { createLoop as engineLoop } from 'pips-engine/app/loop.js';
import { createSteady } from 'pips-engine/look/steady.js';

/** @param {Omit<Parameters<typeof engineLoop>[0], 'beat' | 'drawn' | 'paused'>} hooks */
export function createLoop(hooks) {
  const steady = createSteady();
  return engineLoop({
    ...hooks,
    beat: () => steady.beat,
    drawn: (now, lively) => {
      steady.frame(now, lively);
      // Good again after a slow spell: what was counted against the device is taken back.
      if (steady.earned) steady.sharper();
    },
    paused: () => steady.pause(),
  });
}
