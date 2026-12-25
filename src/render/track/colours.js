/**
 * @file The colours of a track, by role, as the station and the cars of the same coaster wear them: of the theme of
 * its place, else of the paint that was chosen, else as made.
 */
import { themeOf } from '../../core/park/index.js';
import { PAINTS, PALETTE, paletteRow, roleNumber } from '../../shared/palette.js';
import { LAND_COLOURS } from '../gl/land-colours.js';
import { THEMES } from '../../shared/themes/index.js';

/** Iron, stone and wood: what paint and themes leave alone. */
const FIXED = { iron: '#5b7a8c', ironInk: '#173f45', stone: '#b9c2c6', stoneInk: '#525d73', wood: '#c98f5a' };

/**
 * @param {{ state: any, world: any }} park @param {{ id: number, paint?: number }} ride
 */
export function coloursOf({ state, world }, ride) {
  const theme = THEMES[themeOf(world, state, ride) ?? ''];
  const roles = theme ? theme.built[ride.id & 1] : PAINTS[ride.paint ?? 0];
  const row = roles && Object.keys(roles).length ? paletteRow(roles) : PALETTE;
  const of = (role, shade) => row[roleNumber(role, shade)];
  return {
    ...FIXED,
    rail: of('roof1'), railInk: of('roof1', 'ink'),
    spine: of('car1'), spineInk: of('car1', 'ink'),
    post: of('post'), postInk: of('post', 'ink'),
    deck: of('base'), deckDark: of('base', 'dark'),
    trim: of('trim'), trimInk: of('trim', 'ink'),
    flag: of('cloth'),
    land: { ...LAND_COLOURS, ...theme?.land },
  };
}
