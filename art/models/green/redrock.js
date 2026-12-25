/**
 * @file A red rock: a big stone in flat layers with a crack, a smaller one beside it and a pebble, on sand. Flat faces
 * and bands of colour, so that it does not read as something round and soft.
 */
import { cyl, mesh, rod } from '../../kit/index.js';
import { SAND, patch } from './parts.js';

/** One layer of a stone, with `n` flat sides: its radius above and below, how thick, where it lies and how it is turned. */
function slab(top, bottom, h, colour, [x, y, z], turn, n = 7) {
  const flat = cyl(top, bottom, h, colour, [0, 0, 0], n).toNonIndexed();
  flat.computeVertexNormals();
  return flat.rotateY(turn).translate(x, y + h / 2, z);
}

const make = () =>
  mesh([
    ...patch(0.5, SAND),
    // The big stone, a little to the left as it is seen.
    slab(0.31, 0.34, 0.16, '#b9602f', [-0.13, 0, 0.05], 0.3),
    slab(0.27, 0.3, 0.12, '#f0a05c', [-0.12, 0.16, 0.05], 0.9),
    slab(0.23, 0.26, 0.1, '#c2632f', [-0.15, 0.28, 0.04], 0.5),
    slab(0.15, 0.2, 0.12, '#f2ab6c', [-0.17, 0.38, 0.03], 1.2, 6),
    // The crack, down the side that is seen.
    rod([[0.08, 0.32, 0.27], [0.12, 0.22, 0.31], [0.17, 0.17, 0.29], [0.17, 0.02, 0.34]], 0.02, '#6e321c', 8),
    // The smaller stone, apart from it to the right, and a pebble.
    slab(0.14, 0.17, 0.11, '#cf7038', [0.3, 0, -0.17], 0.2, 5),
    slab(0.08, 0.12, 0.1, '#f2ab6c', [0.29, 0.11, -0.18], 1, 5),
    slab(0.05, 0.09, 0.07, '#b9602f', [0.02, 0, 0.4], 0.7, 5),
  ]);

export default {
  name: 'redrock',
  set: 'common',
  sketch: true,
  frames: { e: make },
};
