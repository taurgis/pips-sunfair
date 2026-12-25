/** @file Whether the park takes a track: what it covers low is free, and what grows there makes way. */
import { BELOW } from './rules.js';

/** What grows where the rails come makes way: its tile counts as low. */
export function clearing(track, site) {
  const felled = (site.wild ?? []).filter((grows) => {
    for (let i = 0; i < track.n; i++) {
      if (track.h[i] - BELOW < grows.top && Math.abs(track.x[i] - grows.x) < grows.reach && Math.abs(track.y[i] - grows.y) < grows.reach) {
        return true;
      }
    }
    return false;
  });
  if (felled.length) track.data.low = [...new Set([...track.data.low, ...felled.map((grows) => grows.tile)])].sort((a, b) => a - b);
}

/** True when the park takes this track: what it covers low is free. */
export function fitsPark(track, station, site) {
  clearing(track, site);
  return !site.fits || site.fits(station.x, station.y, track.data.low);
}
