/**
 * What `trackOf` says to the first strokes, each as text. Runs in Node and in a browser alike. The strokes are
 * made with `Math.sin`, so they are rounded to sixteenths of a tile first: a browser may round a sine differently.
 */
import { trackOf } from '../../src/core/coaster/index.js';
import { makePark, openTiles } from './parks.mjs';
import { stroke } from './strokes.mjs';

export function answers(count) {
  const parks = [makePark(1), makePark(2, 6, 30)];
  return Array.from({ length: count }, (_, i) => {
    const park = parks[i % 2];
    const drawn = stroke(i, openTiles(park)).map(([x, y]) => [Math.round(x * 16) / 16, Math.round(y * 16) / 16]);
    const a = trackOf(drawn, park);
    return JSON.stringify(a.ok === false ? a.why : [a.points, a.round, a.low, a.station]);
  });
}
