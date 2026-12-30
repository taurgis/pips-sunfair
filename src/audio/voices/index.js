// Which voice of the tune each ride, stall and giant plays: `carousel` for what turns, `coaster` for what
// runs or drops, `calm` for what floats, sways or is climbed, `stall` for stalls and giants. A new kind
// adds its own file and line, in the order of the alphabet.

import { THINGS } from '../../shared/catalog/index.js';
import { balloons } from './balloons.js';
import { bobCarousel } from './bob-carousel.js';
import { carousel } from './carousel.js';
import { caterpillarTrain } from './caterpillar-train.js';
import { chairSwing } from './chair-swing.js';
import { chairlift } from './chairlift.js';
import { climbingNet } from './climbing-net.js';
import { coaster } from './coaster.js';
import { elephant } from './elephant.js';
import { frogTower } from './frog-tower.js';
import { giantGiraffe } from './giant-giraffe.js';
import { giantGoat } from './giant-goat.js';
import { giantOctopus } from './giant-octopus.js';
import { giantTurtle } from './giant-turtle.js';
import { giraffeSlide } from './giraffe-slide.js';
import { icecream } from './icecream.js';
import { lilyBoats } from './lily-boats.js';
import { mineTrain } from './mine-train.js';
import { moonFerry } from './moon-ferry.js';
import { moonflower } from './moonflower.js';
import { octopusMill } from './octopus-mill.js';
import { sledgeRun } from './sledge-run.js';
import { storyCorner } from './story-corner.js';
import { sunClock } from './sun-clock.js';
import { sunflowerWheel } from './sunflower-wheel.js';
import { swanPond } from './swan-pond.js';
import { swingBoat } from './swing-boat.js';
import { teacups } from './teacups.js';
import { train, trainBell, trainWhistle } from './train.js';
import { turtleMill } from './turtle-mill.js';
import { waterSlide } from './water-slide.js';

export const MUSIC_VOICES = Object.freeze({
  balloons,
  'bob-carousel': bobCarousel,
  carousel,
  'caterpillar-train': caterpillarTrain,
  'chair-swing': chairSwing,
  chairlift,
  'climbing-net': climbingNet,
  coaster,
  elephant,
  'frog-tower': frogTower,
  'giant-giraffe': giantGiraffe,
  'giant-goat': giantGoat,
  'giant-octopus': giantOctopus,
  'giant-turtle': giantTurtle,
  'giraffe-slide': giraffeSlide,
  icecream,
  'lily-boats': lilyBoats,
  'mine-train': mineTrain,
  'moon-ferry': moonFerry,
  moonflower,
  'octopus-mill': octopusMill,
  'sledge-run': sledgeRun,
  'story-corner': storyCorner,
  'sun-clock': sunClock,
  'sunflower-wheel': sunflowerWheel,
  'swan-pond': swanPond,
  'swing-boat': swingBoat,
  teacups,
  train,
  'train-bell': trainBell,
  'train-whistle': trainWhistle,
  'turtle-mill': turtleMill,
  'water-slide': waterSlide,
});

/** A kind without a file of its own rings with the stalls when it is a thing, and plays the tune when it is a ride. */
export function musicVoiceOf(kind) {
  if (Object.prototype.hasOwnProperty.call(MUSIC_VOICES, kind)) return MUSIC_VOICES[kind];
  return Object.prototype.hasOwnProperty.call(THINGS, kind) ? 'stall' : 'carousel';
}
