/**
 * @file Which theme every tile of the island wears: the park's, or its area's, and on the lot of a ride or thing that of
 * the ride or thing itself (core/park, `themeOf`). Also which tiles are lots, so that all of one ride gets one colour.
 */
import { themeOf } from '../../core/park/index.js';
import { rideTiles, thingTiles } from '../../core/park/stays.js';
import { RIDES } from '../../shared/catalog/index.js';
import { N } from '../../shared/iso.js';
import { THEMES } from '../../shared/themes/index.js';

/** The names of the themes; a tile holds the place of one in this list, plus one, or 0 for none. */
export const NAMES = Object.keys(THEMES);

const numberOf = (name) => (name ? NAMES.indexOf(name) + 1 : 0);

/**
 * @param {import('../../contracts.js').Park|null} park
 * @param {Uint8Array} themes `N * N`: filled with the theme of each tile
 * @param {Uint8Array} colours `N * N`: filled with 1 or 2 on a lot, by the number of what stands there, else 0
 * @returns {boolean} whether the theme of the whole park is one that we know
 */
export function fillTiles(park, themes, colours) {
  themes.fill(0);
  colours.fill(0);
  if (!park) return false;
  const { state, world } = park;
  for (let tile = 0; tile < N * N; tile++) {
    themes[tile] = numberOf(state.themes?.[world.areas[world.area[tile]]?.name] ?? state.theme);
  }
  const lay = (tiles, stay) => {
    const theme = numberOf(themeOf(world, state, stay));
    for (const tile of tiles) {
      if (tile < 0 || tile >= N * N) continue;
      themes[tile] = theme;
      colours[tile] = 1 + (stay.id & 1);
    }
  };
  for (const ride of state.rides) if (RIDES[ride.kind]) lay(rideTiles(ride.kind, ride.x, ride.y).lot, ride);
  for (const thing of state.things) lay(thingTiles(thing.kind, thing.tile), thing);
  return numberOf(state.theme) > 0;
}
