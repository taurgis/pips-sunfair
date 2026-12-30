// The noise of each ride: a phrase that is played again and again while it turns and is near.
// `period`: seconds until the next phrase. `plan(rng)`: its steps (audio/steps.js). Steps of one voice
// each, no notes of the instruments: the tune is the music's. A new ride adds its own line, and its file.

import { carousel } from './carousel.js';
import { chairSwing } from './chair-swing.js';
import { caterpillarTrain } from './caterpillar-train.js';
import { coaster } from './coaster.js';
import { elephant } from './elephant.js';
import { giraffeSlide } from './giraffe-slide.js';
import { lilyBoats } from './lily-boats.js';
import { moonFerry } from './moon-ferry.js';
import { moonflower } from './moonflower.js';
import { storyCorner } from './story-corner.js';
import { sunClock } from './sun-clock.js';
import { sunflowerWheel } from './sunflower-wheel.js';
import { swanPond } from './swan-pond.js';
import { swingBoat } from './swing-boat.js';
import { teacups } from './teacups.js';
import { train, trainBell, trainWhistle } from './train.js';

export const NOISES = Object.freeze({
  carousel,
  'chair-swing': chairSwing,
  'caterpillar-train': caterpillarTrain,
  coaster,
  elephant,
  'giraffe-slide': giraffeSlide,
  'lily-boats': lilyBoats,
  'moon-ferry': moonFerry,
  moonflower,
  'story-corner': storyCorner,
  'sun-clock': sunClock,
  'sunflower-wheel': sunflowerWheel,
  'swan-pond': swanPond,
  'swing-boat': swingBoat,
  teacups,
  train,
  'train-bell': trainBell,
  'train-whistle': trainWhistle,
});

export const noiseOf = (kind) => (Object.prototype.hasOwnProperty.call(NOISES, kind) ? NOISES[kind] : null);
