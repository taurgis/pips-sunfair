/** @file One animal of the hours as a model: all shapes, drawn live, in the meadow's set. */
import { group, mesh } from '../../../kit/index.js';

/** @param {string} name @param {Record<string, () => import('three').BufferGeometry[]>} parts */
export const live = (name, parts) => ({
  name: `hour-${name}`,
  set: 'meadow',
  live: true,
  outline: false,
  ride: { big: 3 },
  frames: {},
  shapes: Object.fromEntries(Object.entries(parts).map(([part, make]) => [part, () => group(mesh(make()))])),
});
