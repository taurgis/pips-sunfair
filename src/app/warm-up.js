/**
 * @file Heavy work that is done behind the start screen, so that the first park does not stutter: the land of the island
 * is worked out, the painter makes its shader programs before the first set, and the sets that every park of the first
 * day shows come in one after the other, a few pieces a frame.
 */
import { worldOf } from '../core/world/index.js';
import { GIANTS } from '../shared/catalog/index.js';
import { guard, waited } from 'pips-engine/app/guard.js';

/** The land first: it is the largest part of the first picture. Then the giants that sleep under the clouds round it. */
const SETS = [
  'common', 'land', ...GIANTS.map((giant) => `${giant.kind}-asleep`), 'visitors', 'meadow', 'pip',
];

/** @param {{ painter: import('../contracts.js').Painter }} parts */
export function warmUp({ painter }) {
  guard(() => {
    waited(async () => {
      // After the start screen has been seen. The first park then has its land at once.
      await new Promise((done) => setTimeout(done, 50));
      worldOf('home');
      for (const set of SETS) await painter.load(set);
    });
  });
}
