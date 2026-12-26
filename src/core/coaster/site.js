/**
 * @file The park as the track planner needs it: its ground (ground.js), and where a station may come.
 */
import { N, inIsland } from '../../shared/iso.js';
import { gridOf } from '../park/grid.js';
import { rideAt } from '../park/place.js';
import { groundOf } from './ground.js';

/**
 * @param {import('../../contracts.js').Park} park
 * @returns {import('../../contracts.js').TrackSite}
 */
export function siteOf({ state, world }) {
  const grid = gridOf(state, world);
  let net = null;
  const lots = new Map();
  const at = (tx, ty, low) => {
    if (!inIsland(tx, ty) || !inIsland(tx + 3, ty + 3)) return false;
    net ??= grid.network();
    return rideAt(grid, net, 'coaster', tx, ty, low) !== null;
  };
  return {
    ...groundOf({ state, world }, grid),
    lot(tx, ty) {
      const key = ty * N + tx;
      if (!lots.has(key)) lots.set(key, at(tx, ty, []));
      return lots.get(key);
    },
    fits: at,
  };
}
