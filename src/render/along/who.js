/** @file Who may sit where the child sits on a ride, and who is drawn finer because they sit close by. */
const KINDS = ['rabbit', 'hedgehog', 'penguin', 'mouse', 'mole', 'duck'];

/** Not drawn where the child sits. */
export const VISITORS = new Set([...KINDS, 'guest-rabbit', 'guest-mouse', 'guest-mole']);

/** Within this many tiles of the eyes somebody who sits is drawn finer: round eyes, and no facets. */
export const CLOSE = 2.6;

/** A bit of `how` beside those of render/gl/sprite-shaders.js: drawn finer, with the light in the eyes. */
export const CLOSE_BIT = 512;

/** A bit of `how`: not drawn where it comes right up to the eyes. */
export const AWAY_BIT = 1024;

/** A bit of `how`: at night in the warm light of the Sun Clock, so that its animal of the hour shows. */
export const WARM_BIT = 2048;

/** A bit of `how`: made of stiff pieces that lie in one face, so no ink along the slight folds between them. */
export const SEAM_BIT = 4096;

/**
 * Trunks and the signs of the stops stand a few hands from the rails and would fill the picture as they pass, or for as
 * long as the train waits beside one.
 */
export const TALL = new Set(['train-stop', 'tree', 'tree2', 'pink', 'spruce', 'stonepine', 'willow']);
/** So near to the eyes what is in `TALL` is left out, in tiles. */
export const ROOM_AHEAD = 1.6;

/** For each picture of somebody, the model with the finer shapes (art/models/animals/near.js). */
export const FINER = new Map(
  [...VISITORS, ...KINDS.map((kind) => `train-${kind}`)].map((model) => [model, `${model}-near`]),
);
