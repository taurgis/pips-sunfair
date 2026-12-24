/**
 * @file What each model is, for a theme: how it is dressed, and whether it grows. All of it from the catalog, so that a
 * new ride, stall or tree is dressed without a line here. A model that is not in the catalog is a part of a ride.
 */
import { RIDES, THINGS, WILD } from '../../shared/catalog/index.js';

/** Animals and what they carry keep their own colours; colours of balloons say what somebody wants. */
const OWN = new Set(['rabbit', 'hedgehog', 'penguin', 'mouse', 'mole', 'duck', 'pip', 'balloons', 'carried', 'booth-friend', 'stall-light',
  'icecream-cone']);
const ROOFED = new Set(['bandstand', 'parasol', 'shelter']);
const EDGED = new Set(['fence', 'hedge', 'lights', 'pennants']);
const BEDS = new Set(['tulip', 'sun', 'rose', 'lavender']);
const TREES = new Set(['tree', 'tree2', 'pink', 'willow', 'spruce', 'stonepine', 'pine', 'snowpine', 'topiary']);
/** What stands in the land besides the catalog, and takes snow like what grows. */
const LAND = new Set(['bigtree', 'bigflower', 'arch', 'mountain', 'lighthouse', 'post', 'fountain']);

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

/** Whether it takes the row of what grows: leaves, frost, and snow on slopes too. @param {string} model */
export const grows = (model) => LAND.has(model) || model in WILD || (model in THINGS && !THINGS[model].serves && !ROOFED.has(model));

/** The models and frames behind the numbers that the painter gave. */
export function createKinds() {
  const models = /** @type {string[]} */ ([]);
  const frames = /** @type {string[]} */ ([]);
  return {
    /** @param {number} id @param {string} model @param {string} [frame] */
    note(id, model, frame) {
      models[id] = model;
      frames[id] = frame ?? '';
    },
    modelOf: (id) => models[id] ?? '',
    frameOf: (id) => frames[id] ?? '',
    kindOf,
    grows,
    /** @param {string} model */
    lot: (model) => RIDES[model],
  };
}
