/** @file The parks and strokes that the rail tools go through, the same ones in Node and in a browser. */
import { createPark, newState } from '../../src/core/park/index.js';
import { parkWith, strokeOf, designOn, broken } from '../../tests/core/train/strokes.js';

/** An empty island, a half full one and a full one, as the sheet means them. */
export const RIDES = [0, 6, 16];
/** So many parks of each, each with many strokes. */
const PARKS = 4;

const parks = new Map();
function parkOf(rides, n) {
  const key = `${rides}/${n}`;
  if (!parks.has(key)) {
    const state = rides ? parkWith(100 + n, rides).state : newState('free');
    parks.set(key, createPark({ ...state, day: 8 }));
  }
  return parks.get(key);
}

/** The stroke with this number: whose park it is, and what the planner makes of it. */
export function one(k) {
  const rides = RIDES[k % RIDES.length];
  const park = parkOf(rides, Math.floor(k / RIDES.length) % PARKS);
  const line = strokeOf(k);
  const { input, made, steps } = designOn(park, line);
  return { rides, made, steps, broken: made.ok ? broken(input, made) : null };
}
