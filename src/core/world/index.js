/**
 * @file The fixed land. A stand-in until package BD: one round meadow in the sea, with an avenue from the gate.
 */
import { N, TILES, tileOf } from '../../shared/iso.js';

const RADIUS = 27;

/** @returns {import('../../contracts.js').World} */
export function worldOf(name) {
  const ground = new Uint8Array(TILES);
  const area = new Uint8Array(TILES);
  const road = new Uint8Array(TILES);
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const dx = x + 0.5 - N / 2;
      const dy = y + 0.5 - N / 2;
      ground[tileOf(x, y)] = dx * dx + dy * dy < RADIUS * RADIUS ? 1 : 0;
    }
  }
  const lay = (x, y) => {
    road[tileOf(x, y)] = 1;
    ground[tileOf(x, y)] = 1;
  };
  for (let y = 36; y < 58; y++) for (let x = 31; x < 34; x++) lay(x, y);
  for (let x = 20; x < 45; x++) lay(x, 36);
  return {
    name, ground, area, road, gates: [tileOf(31, 57), tileOf(32, 57), tileOf(33, 57)],
    areas: [{ name: 'meadow', middle: [32, 46], hearts: 0 }],
    wonders: [], giants: [], wild: new Map(),
  };
}
