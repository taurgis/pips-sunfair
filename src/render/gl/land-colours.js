/**
 * @file The colours of the land, by name. Row 0 is how the island was made (docs/reference/park/site/js/draw.js); another row
 * gives other colours to the tiles that name it in `map`, such as snow or fallen leaves of a theme.
 */

export const LAND_COLOURS = Object.freeze({
  meadow: '#94d16b', meadowMid: '#80c263', meadowDark: '#6bb35c', meadowTuft: '#54994f',
  garden: '#a8de78', gardenMid: '#94d16e', gardenDark: '#80c26b', gardenTuft: '#66ad5c',
  petalWhite: '#fffaf2', petalPink: '#ffb3cc', petalYellow: '#ffdb5c', petalHeart: '#ffcc40',
  forest: '#66a857', forestMid: '#54944f', forestDark: '#42804d', forestTuft: '#366b42', forestSpeck: '#b88c52',
  sand: '#fae3a8', sandMid: '#f5d99c', sandDark: '#ebc98c', sandSpeck: '#dbb87a', shell: '#ffbfb8',
  rock: '#f5b873', rockMid: '#eba363', rockDark: '#de8c54', rockSpeck: '#c77347',
  snow: '#faffff', snowMid: '#e8f5ff', snowDark: '#d1e6f7', snowSpeck: '#b8d6f2',
  sea: '#4fb5e3', seaLight: '#6bccf0', seaDark: '#3da1d9', shallow: '#78d6eb', foam: '#f0fcff', glint: '#ffffff',
  edge: '#a88059', snowEdge: '#9eadc7', stone: '#f7e0b8', stoneMid: '#edd1a6', stoneDark: '#e3c499',
  worn: '#e2bd8a', wornDark: '#cea470', yard: '#e4b684', yardDark: '#d6a472', yardLine: '#b98a60', yardKerb: '#8f6647',
  shallowSand: '#a5e3df',
});

export const LAND_NAMES = Object.freeze(Object.keys(LAND_COLOURS));
