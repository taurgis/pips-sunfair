/** @file One `RideShow` for each kind of ride: add your own line, in the order of the alphabet. */

import caterpillarTrain from './caterpillar-train.js';
import { elephant } from './elephant.js';

/** @type {Readonly<Record<string, import('../../contracts.js').RideShow>>} */
export const SHOWS = Object.freeze({
  'caterpillar-train': caterpillarTrain,
  elephant,
});
