/**
 * @file The name of every ride, thing and animal, as messages `names.<kind>`. One line for each kind.
 */
import { registerMessages } from '../../i18n/index.js';
import bandstand from './bandstand.js';
import bench from './bench.js';
import bin from './bin.js';
import birdhouse from './birdhouse.js';
import bunch from './bunch.js';
import bush from './bush.js';
import cactus from './cactus.js';
import carousel from './carousel.js';
import chairSwing from './chair-swing.js';
import caterpillarTrain from './caterpillar-train.js';
import chips from './chips.js';
import coaster from './coaster.js';
import daisies from './daisies.js';
import drinks from './drinks.js';
import dry from './dry.js';
import duck from './duck.js';
import elephant from './elephant.js';
import fence from './fence.js';
import flag from './flag.js';
import foxglove from './foxglove.js';
import giraffeSlide from './giraffe-slide.js';
import hedge from './hedge.js';
import hedgehog from './hedgehog.js';
import hydrangea from './hydrangea.js';
import icecream from './icecream.js';
import lamp from './lamp.js';
import lantern from './lantern.js';
import lavender from './lavender.js';
import lights from './lights.js';
import lilyBoats from './lily-boats.js';
import mole from './mole.js';
import moonFerry from './moon-ferry.js';
import moonflower from './moonflower.js';
import mouse from './mouse.js';
import palm from './palm.js';
import parasol from './parasol.js';
import penguin from './penguin.js';
import pennants from './pennants.js';
import pine from './pine.js';
import pink from './pink.js';
import pinwheel from './pinwheel.js';
import planter from './planter.js';
import pond from './pond.js';
import rabbit from './rabbit.js';
import redrock from './redrock.js';
import rock from './rock.js';
import rose from './rose.js';
import shelter from './shelter.js';
import shroom from './shroom.js';
import signpost from './signpost.js';
import spout from './spout.js';
import spruce from './spruce.js';
import stonepine from './stonepine.js';
import sun from './sun.js';
import storyCorner from './story-corner.js';
import sunClock from './sun-clock.js';
import sunflowerWheel from './sunflower-wheel.js';
import swanPond from './swan-pond.js';
import swingBoat from './swing-boat.js';
import teacups from './teacups.js';
import toilet from './toilet.js';
import topiary from './topiary.js';
import train from './train.js';
import tree from './tree.js';
import tree2 from './tree2.js';
import tulip from './tulip.js';
import water from './water.js';
import willow from './willow.js';

const NAMES = {
  bandstand,
  bench,
  bin,
  birdhouse,
  bunch,
  bush,
  cactus,
  carousel,
  'chair-swing': chairSwing,
  'caterpillar-train': caterpillarTrain,
  chips,
  coaster,
  daisies,
  drinks,
  dry,
  duck,
  elephant,
  fence,
  flag,
  foxglove,
  'giraffe-slide': giraffeSlide,
  hedge,
  hedgehog,
  hydrangea,
  icecream,
  lamp,
  lantern,
  lavender,
  lights,
  mole,
  'moon-ferry': moonFerry,
  moonflower,
  mouse,
  palm,
  parasol,
  penguin,
  pennants,
  pine,
  pink,
  pinwheel,
  planter,
  pond,
  rabbit,
  redrock,
  rock,
  rose,
  shelter,
  shroom,
  signpost,
  spout,
  spruce,
  stonepine,
  sun,
  'story-corner': storyCorner,
  'sun-clock': sunClock,
  'sunflower-wheel': sunflowerWheel,
  'lily-boats': lilyBoats,
  'swan-pond': swanPond,
  'swing-boat': swingBoat,
  teacups,
  toilet,
  topiary,
  train,
  tree,
  tree2,
  tulip,
  water,
  willow,
};

registerMessages('names', Object.fromEntries(['nl', 'en']
  .map((locale) => [locale, Object.fromEntries(Object.entries(NAMES).map(([kind, name]) => [kind, name[locale]]))])));

/** The message key of the name of a kind. @param {string} kind */
export const nameKey = (kind) => `names.${kind}`;
