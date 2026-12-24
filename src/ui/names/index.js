/**
 * @file The name of every ride and thing, as messages `names.<kind>`. One line for each kind.
 */
import { registerMessages } from '../../i18n/index.js';
import bench from './bench.js';
import bin from './bin.js';
import bush from './bush.js';
import carousel from './carousel.js';
import caterpillarTrain from './caterpillar-train.js';
import chips from './chips.js';
import coaster from './coaster.js';
import drinks from './drinks.js';
import elephant from './elephant.js';
import fence from './fence.js';
import flag from './flag.js';
import giraffeSlide from './giraffe-slide.js';
import icecream from './icecream.js';
import lamp from './lamp.js';
import parasol from './parasol.js';
import pink from './pink.js';
import rock from './rock.js';
import shelter from './shelter.js';
import shroom from './shroom.js';
import sun from './sun.js';
import sunflowerWheel from './sunflower-wheel.js';
import swanPond from './swan-pond.js';
import teacups from './teacups.js';
import toilet from './toilet.js';
import tree from './tree.js';
import tree2 from './tree2.js';
import tulip from './tulip.js';

const NAMES = {
  bench,
  bin,
  bush,
  carousel,
  'caterpillar-train': caterpillarTrain,
  chips,
  coaster,
  drinks,
  elephant,
  fence,
  flag,
  'giraffe-slide': giraffeSlide,
  icecream,
  lamp,
  parasol,
  pink,
  rock,
  shelter,
  shroom,
  sun,
  'sunflower-wheel': sunflowerWheel,
  'swan-pond': swanPond,
  teacups,
  toilet,
  tree,
  tree2,
  tulip,
};

registerMessages('names', Object.fromEntries(['nl', 'en']
  .map((locale) => [locale, Object.fromEntries(Object.entries(NAMES).map(([kind, name]) => [kind, name[locale]]))])));

/** The message key of the name of a kind. @param {string} kind */
export const nameKey = (kind) => `names.${kind}`;
