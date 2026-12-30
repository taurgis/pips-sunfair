// Sound effects as *pure plans*: (name, theme, rng, detail) -> list of steps (audio/steps.js).
// Every note comes from the pentatonic scale of the theme that is playing, so effects are always in
// key with the music. Levels are low on purpose: nothing here may startle a child, and nothing
// sounds like a punishment. What each sound is, how loud it has to be and how it takes turns is in
// `sounds/`. Reading that book and making a plan sound is the engine's: each step takes a voice of
// Sunfair's budget (budget.js), and the park round you (round/queue.js) plays through the same.

import { createEffects } from 'pips-engine/audio/effects.js';
import { UI_SOUNDS } from './sounds/ui.js';
import { BUILD_SOUNDS } from './sounds/build.js';
import { PARK_SOUNDS } from './sounds/park.js';
import { GIANT_SOUNDS } from './sounds/giants.js';
import { STALL_SOUNDS } from './sounds/stalls.js';
import { RIDE_SOUNDS } from './sounds/ride.js';
import { ANIMAL_SOUNDS } from './sounds/animals.js';

/** Every sound there is, by name. */
export const SOUNDS = Object.freeze({
  ...UI_SOUNDS, ...BUILD_SOUNDS, ...PARK_SOUNDS, ...GIANT_SOUNDS, ...STALL_SOUNDS, ...RIDE_SOUNDS, ...ANIMAL_SOUNDS,
});

export const SOUND_NAMES = Object.freeze(Object.keys(SOUNDS));
export const { soundOf, effectPlan } = createEffects(SOUNDS);
export { planLength, playEffect, stepLength } from 'pips-engine/audio/effects.js';
