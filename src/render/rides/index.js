/** @file One `RideShow` for each kind of ride (render/rides/form.js): add your own line, in the order of the alphabet. */

import carousel from './carousel.js';
import chairSwing from './chair-swing.js';
import caterpillarTrain from './caterpillar-train.js';
import coaster from './coaster.js';
import { elephant } from './elephant.js';
import { giraffeSlide } from './giraffe-slide.js';
import lilyBoats from './lily-boats.js';
import moonFerry from './moon-ferry.js';
import moonflower from './moonflower.js';
import storyCorner from './story-corner.js';
import sunClock from './sun-clock.js';
import sunflowerWheel from './sunflower-wheel.js';
import swanPond from './swan-pond.js';
import swingBoat from './swing-boat.js';
import teacups from './teacups.js';

/** @type {Readonly<Record<string, import('../../contracts.js').RideShow>>} */
export const SHOWS = Object.freeze({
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
});
