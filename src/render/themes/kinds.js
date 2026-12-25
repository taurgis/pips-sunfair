/**
 * @file What each model is, for a theme: how it is dressed, and whether it grows. All of it from the catalog, so that a
 * new ride, stall or tree is dressed without a line here. A model that is not in the catalog is a part of a ride.
 */
import { RIDES, THINGS, WILD, specOf } from '../../shared/catalog/index.js';

/** Animals and what they carry keep their own colours; colours of balloons say what somebody wants. */
const OWN = new Set(['rabbit', 'hedgehog', 'penguin', 'mouse', 'mole', 'duck', 'pip', 'balloons', 'carried', 'booth-friend', 'stall-light',
  'icecream-cone']);
const ROOFED = new Set(['bandstand', 'parasol', 'shelter']);
const EDGED = new Set(['fence', 'hedge', 'lights', 'pennants']);
const BEDS = new Set(['tulip', 'sun', 'rose', 'lavender']);
const TREES = new Set(['tree', 'tree2', 'pink', 'willow', 'spruce', 'stonepine', 'pine', 'snowpine', 'topiary']);
/** What stands in the land besides the catalog, and takes snow like what grows. */
const LAND = new Set(['bigtree', 'bigflower', 'arch', 'mountain', 'lighthouse', 'post', 'fountain']);

/** Flowers and bushes that are no bed, tree or wild thing. */
const FLOWERS = new Set(['bush', 'bunch', 'daisies', 'foxglove', 'hedge', 'hydrangea', 'planter', 'pond', 'shroom']);
const TALL_LAND = new Set(['bigtree', 'bigflower']);

/**
 * How a model is dressed: 'ride', 'roofed', 'tree', 'edged', 'bed', 'gate', 'lamp', 'wonder', 'other' (only its
 * colours), or null for who keeps their own.
 * @param {string} model
 */
export function kindOf(model) {
  if (!model || OWN.has(model) || model.startsWith('friend-')) return null;
  if (RIDES[model]) return 'ride';
  if (model === 'fountain') return 'wonder';
  if (model === 'gate' || model === 'lamp') return model;
  if (THINGS[model]?.serves || ROOFED.has(model)) return 'roofed';
  if (EDGED.has(model)) return 'edged';
  if (BEDS.has(model)) return 'bed';
  return TREES.has(model) ? 'tree' : 'other';
}

/**
 * Which rows of a theme it takes: 'tree', 'bed', 'green' for what else grows, or '' for what is built. Where snow lies,
 * everything that is out in the open takes a row of what grows, so that the snow lies on whatever looks up.
 * @param {string} model @param {boolean} snow
 */
export function grows(model, snow) {
  if (BEDS.has(model)) return 'bed';
  if (TREES.has(model) || TALL_LAND.has(model)) return 'tree';
  if (LAND.has(model) || FLOWERS.has(model) || (model in WILD && !ROOFED.has(model))) return 'green';
  return snow && model in THINGS && !THINGS[model].serves && !ROOFED.has(model) ? 'green' : '';
}

/** The models and frames behind the numbers that the painter gave. */
export function createKinds() {
  const models = /** @type {string[]} */ ([]);
  const frames = /** @type {string[]} */ ([]);
  const faces = /** @type {number[]} */ ([]);
  return {
    /** @param {number} id @param {string} model @param {string} [frame] @param {number} [face] of a picture that is turned */
    note(id, model, frame, face) {
      models[id] = model;
      frames[id] = frame ?? '';
      faces[id] = face ?? 0;
    },
    modelOf: (id) => models[id] ?? '',
    frameOf: (id) => frames[id] ?? '',
    faceOf: (id) => faces[id] ?? 0,
    kindOf,
    grows,
    /** The lot of a ride as it lies. @param {string} model @param {number} face */
    lot: (model, face) => specOf({ kind: model, face }),
  };
}
