/**
 * @file What the models of the small secrets are made with. All of them are drawn live, so that they move smoothly.
 * Wild animals between visitors who are animals too: small, without clothes, and lying as low as they really do.
 */
import { INK, group, mesh, nub } from '../../kit/index.js';

/** A model of the set `secrets`: `keep`, so that a small animal does not fall apart. */
export const live = (name, shapes, keep = 600) => ({ name, set: 'secrets', live: true, outline: false, ride: { keep }, frames: {}, shapes });

/** One shape of round things. */
export const shape = (...parts) => () => group(mesh(parts.flat()));

/** A dark eye with its spot of light, at [x, y, z], looking out to the side of `x` and ahead. */
export const eye = ([x, y, z], r) => [
  nub([x, y, z], [r, r, r], INK),
  nub([x + Math.sign(x) * r * 0.45, y + r * 0.45, z + r * 0.6], [r * 0.36, r * 0.36, r * 0.36], '#ffffff'),
];
