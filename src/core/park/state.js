/** @file A new park, its short text, and copies of it. A stand-in until package BD. */

/** @returns {import('../../contracts.js').ParkState} */
export function newState(island = /** @type {import('../../contracts.js').IslandName} */ ('home')) {
  return {
    island, day: 1, open: ['meadow'], rides: [], things: [], paths: new Map(),
    hearts: 0, counted: 0, cart: 3, known: ['carousel'], next: 'plain', wishes: {},
  };
}

/** @param {import('../../contracts.js').ParkState} state */
export function packPark(state) {
  return JSON.stringify({ v: 1, ...state, paths: [...state.paths] });
}

/** @returns {import('../../contracts.js').ParkState|null} null for nonsense */
export function readPark(text) {
  try {
    const data = JSON.parse(text);
    if (data?.v !== 1 || !Array.isArray(data.rides) || !Array.isArray(data.things) || !Array.isArray(data.paths)) return null;
    const { v: _v, paths, ...rest } = data;
    return { ...newState(rest.island), ...rest, paths: new Map(paths) };
  } catch {
    return null;
  }
}

export const copyState = (state) => readPark(packPark(state));
