/** @file The maths of round shapes, from pips-engine: a bendable ball and a swept tube. The bake reads no `tint`, so it is taken off. */
import { blob as ball, tube as sweep } from 'pips-engine/look/geo.js';

const bare = (geometry) => {
  geometry.deleteAttribute('tint');
  return geometry;
};

export const blob = (shape, colour) => bare(ball(shape, colour));

/** `ring` is how many points go round. */
export const tube = ({ ring, ...shape }) => bare(sweep({ ...shape, sides: ring }));
