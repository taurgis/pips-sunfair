/**
 * @file The room under the rails of the coasters: nothing is put down or moved to where it would reach into a track
 * that stands there. A track that is laid later keeps clear of what stands by itself (core/coaster/site.js). What
 * already stands too high stays where it is: only putting something down asks here.
 */
import { APART, BELOW, NEAR, SIDE } from '../coaster/rules.js';
import { fromPoints } from '../coaster/track.js';
import { N, TILES } from '../../shared/iso.js';
import { liveRides } from './stays.js';

/** The rounding of a saved track, which the planner does not know of. */
const PLAY = 0.07;

/** A saved track is read once. */
const read = new WeakMap();
function trackOfRide(ride) {
  let track = read.get(ride.track.points);
  if (!track) read.set(ride.track.points, track = fromPoints(ride.track.points));
  return track;
}

/** Whether no two rails come too near each other: one runs well above the other, or beside it. */
function apart(a, b) {
  for (let i = 0; i < a.n; i++) {
    for (let j = 0; j < b.n; j++) {
      if (Math.abs(a.x[i] - b.x[j]) < NEAR && Math.abs(a.y[i] - b.y[j]) < NEAR && Math.abs(a.h[i] - b.h[j]) < APART - PLAY) return false;
    }
  }
  return true;
}

/**
 * @param {import('../../contracts.js').ParkState} state
 * @param {number} [lifted] the number of a ride that is picked up, and so is not there
 */
export function railsOver(state, lifted) {
  const tracks = liveRides(state).filter((ride) => ride.track && ride.id !== lifted).map(trackOfRide);
  let lowest = null;
  function least() {
    lowest = new Float32Array(TILES).fill(Infinity);
    for (const track of tracks) for (const [tile, height] of track.room) lowest[tile] = Math.min(lowest[tile], height);
    return lowest;
  }
  return {
    /** May something `top` high stand on this tile? @param {number} tile @param {number} top */
    clears: (tile, top) => !tracks.length || (lowest ?? least())[tile] >= top + BELOW - PLAY,
    /** Whether the rails of this coaster keep clear of all of these. @param {import('../../contracts.js').Ride} ride */
    apart: (ride) => tracks.every((track) => apart(track, trackOfRide(ride))),
    /**
     * The lowest rail over or beside this tile: x, y, height. Null when no rail comes there.
     * @returns {[number, number, number]|null}
     */
    at(tile) {
      /** @type {[number, number, number]|null} */
      let found = null;
      for (const { n, x, y, h } of tracks) {
        for (let i = 0; i < n; i++) {
          const near = Math.abs(x[i] - (tile % N) - 0.5) <= 0.5 + SIDE && Math.abs(y[i] - Math.floor(tile / N) - 0.5) <= 0.5 + SIDE;
          if (near && (!found || h[i] < found[2])) found = [x[i], y[i], h[i]];
        }
      }
      return found;
    },
  };
}
