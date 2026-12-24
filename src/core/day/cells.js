/**
 * @file Quarter tiles. A path tile is a small roundabout with one way out at each quarter, so nobody
 * ever meets head-on:
 *   3 north-west leaves west    | 2 north-east leaves north
 *   0 south-west leaves south   | 1 south-east leaves east
 */
import { N, spotOf, tileOf } from '../../shared/iso.js';

export const CELLS = N * N * 4;
const DX = [0, 1, 0, -1];
const DY = [1, 0, -1, 0];
/** The quarter where somebody arrives who left the tile before by this quarter. */
const INTO = [3, 0, 1, 2];

/** The next quarter of the same tile. */
export const round = (c) => (c & ~3) | ((c + 1) & 3);

/** The quarter of the neighbour that the way out of this one leads to, or -1 outside the island. */
export function onward(c) {
  const q = c & 3;
  const tile = c >> 2;
  const x = (tile % N) + DX[q];
  const y = ((tile / N) | 0) + DY[q];
  return x < 0 || y < 0 || x >= N || y >= N ? -1 : ((y * N + x) << 2) | INTO[q];
}

/** The quarters from which one step leads to this one. */
export function intoFrom(c) {
  const q = c & 3;
  const tile = c >> 2;
  const before = (q + 3) & 3;
  const x = (tile % N) - DX[before];
  const y = ((tile / N) | 0) - DY[before];
  const same = (tile << 2) | before;
  return x < 0 || y < 0 || x >= N || y >= N ? [same, -1] : [same, ((y * N + x) << 2) | before];
}

const spots = new Float32Array(CELLS * 2);
for (let c = 0; c < CELLS; c++) {
  const [x, y] = spotOf(c);
  spots[c * 2] = x;
  spots[c * 2 + 1] = y;
}
export const xOf = (c) => spots[c * 2];
export const yOf = (c) => spots[c * 2 + 1];
/** The quarter that holds the point (x, y). */
export function cellAt(x, y) {
  const east = x - Math.floor(x) >= 0.5;
  const south = y - Math.floor(y) >= 0.5;
  const q = south ? (east ? 1 : 0) : (east ? 2 : 3);
  return tileOf(x, y) * 4 + q;
}
