/** @file Who may sit where the child sits on a ride, and who and what is drawn finer because it is close by. */
import { PIECES, THEMES } from '../../shared/themes/index.js';

const KINDS = ['rabbit', 'hedgehog', 'penguin', 'mouse', 'mole', 'duck'];
/** The name of a piece of a feast that has a shape of its own to draw. */
const PIECE = new RegExp(`^(${Object.keys(THEMES).join('|')})-(${PIECES.filter((name) => name !== 'cord').join('|')})$`);

/** Not drawn where the child sits. */
export const VISITORS = new Set([...KINDS, 'guest-rabbit', 'guest-mouse', 'guest-mole']);

/** Within this many tiles of the eyes somebody is drawn finer: round eyes, and no facets. */
export const CLOSE = 2.6;

/** A bit of `how` beside those of render/gl/sprite-shaders.js: drawn finer, with the light in the eyes. */
export const CLOSE_BIT = 512;

/** A bit of `how`: not drawn where it comes right up to the eyes. */
export const AWAY_BIT = 1024;

/**
 * A bit of `how`: at night in a warm lamp's light. For the animal of the hour of the Sun Clock, and for Pip and whoever
 * is close, so that a face can be read.
 */
export const WARM_BIT = 2048;

/** A bit of `how`: made of stiff pieces that lie in one face, so no ink along the slight folds between them. */
export const SEAM_BIT = 4096;

/** A bit of `how`: the station of a coaster, whose roof thins away while the eyes come down through it. */
export const ROOF_BIT = 8192;

/** Above this many tiles a part of a station is its roof or what holds it (core/coaster/shape.js, `eaves`). */
export const ROOF_FROM = 2.45;

/** The nearest that anything comes to the eyes on the way to a seat, in tiles; nearer is left out. */
export const TOO_NEAR = 0.35;

/**
 * Trunks and the signs of the stops stand a few hands from the rails and would fill the picture as they pass, or for as
 * long as the train waits beside one.
 */
export const TALL = new Set(['train-stop', 'tree', 'tree2', 'pink', 'spruce', 'pine', 'stonepine', 'palm', 'willow']);
/** So near to the eyes what is in `TALL` is left out, in tiles. */
export const ROOM_AHEAD = 1.6;
/** The models that grow a crown, which a car that passes may meet. */
export const CROWNS = /^(tree2?|pink|(snow|stone)?pine|spruce|willow|palm)$/;

/** A piece of a feast is its own finer shape: coarser, a round light of a station is a flat six-sided patch. */
class Finer extends Map {
  get(model) { return PIECE.test(model) ? [model] : super.get(model); }
}

/** The friends of Pip at the stalls and in the booths of the rides. */
const WORKERS = [...KINDS.map((kind) => `friend-${kind}`), 'booth-friend', 'ferry-mole'];

/** Everybody with a face: never drawn at the coarsest size while they are large enough to look at. */
export const FACES = new Set([...VISITORS, ...WORKERS, ...KINDS.map((kind) => `train-${kind}`)]);

/**
 * For each picture of somebody, the models with the finer shapes (art/models/animals/near.js). The pieces of the feasts
 * are not listed, so that no set of a feast is fetched for a park that is not dressed.
 */
export const FINER = new Finer(
  [...FACES].map((model) => [model, VISITORS.has(model) ? [`${model}-near`, `${model}-near-stand`] : [`${model}-near`]]),
);
