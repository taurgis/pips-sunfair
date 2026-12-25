/** @file Whether the park takes a track: what it covers low is free, and what grows there makes way. */
import { hillTiles } from './hill.js';
import { BELOW } from './rules.js';

/** What grows where the rails or a hill come makes way, and nothing is put down under a hill: those tiles count as low. */
export function clearing(track, site) {
  const felled = (site.wild ?? []).filter((grows) => {
    for (let i = 0; i < track.n; i++) {
      if (track.h[i] - BELOW < grows.top && Math.abs(track.x[i] - grows.x) < grows.reach && Math.abs(track.y[i] - grows.y) < grows.reach) {
        return true;
      }
    }
    return false;
  });
  const taken = [...felled.map((grows) => grows.tile), ...hillTiles(track)];
  if (taken.length) track.data.low = [...new Set([...track.data.low, ...taken])].sort((a, b) => a - b);
}

/** True when the park takes this track: what it covers low is free. */
export function fitsPark(track, station, site) {
  clearing(track, site);
  return !site.fits || site.fits(station.x, station.y, track.data.low);
}
