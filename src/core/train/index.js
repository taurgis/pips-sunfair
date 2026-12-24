/**
 * @file The park train in whole numbers (docs/rides/park-train.md): a saved train read as rails, stops and
 * crossings, and where it is at any tick. For the day (core/day/) and for the picture.
 */
export * from './constants.js';
export { along, pointAt } from './curve.js';
export { readTrain } from './read.js';
export { passes, ticksFor, timetable, trainAt } from './run.js';
export { SAMPLES } from './samples.js';
export { haltOf, tilesOf } from './way.js';
export { swingOf } from './swing.js';
