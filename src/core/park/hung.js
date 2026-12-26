/**
 * @file The water that boats leave to the gates of a coaster (docs/water.md section 4). A looping, a corkscrew or a helix
 * hangs in a gate or on a mast that can stand nowhere else: what was there stays, so boats that come later go round its
 * feet. Worked out as if there were no boats, so that it follows from the park alone.
 */
import { makeField } from '../coaster/field.js';
import { groundOf } from '../coaster/ground.js';
import { FOOT } from '../coaster/rules.js';
import { supportsOf } from '../coaster/supports.js';
import { fromPoints } from '../coaster/track.js';
import { inIsland, tileOf } from '../../shared/iso.js';
import { liveRides } from './stays.js';

const HUNG = new Set(['gate', 'mast']);
/** A post stands so near the middle of a tile that boats sail on, or nearer, and it is in their way. */
const NEAR = 0.5 + FOOT;

const known = new WeakMap();

/** @param {Pick<import('../../contracts.js').Park, 'state'|'world'>} park */
function worked({ state, world }) {
  const out = new Set();
  const coasters = liveRides(state).filter((ride) => ride.track?.pieces?.length);
  if (!coasters.length) return out;
  const still = state.rides.map(({ boats: _boats, ...ride }) => ride);
  for (const ride of coasters) {
    const ground = makeField(/** @type {any} */ (groundOf({ state: { ...state, rides: still.filter((other) => other.id !== ride.id) }, world })));
    const track = fromPoints(ride.track);
    ground.setHome(track.station);
    for (const post of supportsOf(track, ground)) {
      if (!HUNG.has(post.kind)) continue;
      for (const [u, v] of post.feet) {
        for (let ty = Math.ceil(v - NEAR - 0.5); ty < v + NEAR - 0.5; ty++) {
          for (let tx = Math.ceil(u - NEAR - 0.5); tx < u + NEAR - 0.5; tx++) if (inIsland(tx, ty)) out.add(tileOf(tx, ty));
        }
      }
    }
  }
  return out;
}

/**
 * The tiles that boats keep off, of the park of this grid.
 * @param {{ park: Pick<import('../../contracts.js').Park, 'state'|'world'>, water: Uint8Array }} grid
 */
export function gateTiles(grid) {
  let tiles = known.get(grid);
  if (!tiles) known.set(grid, tiles = grid.water.includes(1) ? worked(grid.park) : new Set());
  return tiles;
}
